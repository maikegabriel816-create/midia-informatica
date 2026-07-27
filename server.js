import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

// Trust proxy to work with secure cookies and rate limiting behind reverse proxies
app.set('trust proxy', 1);

// Enable Helmet to set security headers (CSP configured for fonts and inline scripts)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  }
}));

// Enforce HTTPS in production
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect(`https://${req.get('host')}${req.url}`);
  }
  next();
});

// Enable JSON payload handling up to 10MB to support Base64 images
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Global Rate Limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições originadas deste IP, por favor tente novamente mais tarde.' }
});
app.use(globalLimiter);

// Setup secure session cookie
app.use(session({
  name: 'midia_session',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(48).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 60 * 1000 // 30 minutes inactivity timeout
  }
}));

// CSRF Generation Middleware: Sets session-bound token in a cookie
app.use((req, res, next) => {
  if (req.session) {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }
    res.cookie('XSRF-TOKEN', req.session.csrfToken, {
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
  }
  next();
});

// CSRF Protection Middleware
function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const clientToken = req.headers['x-csrf-token'];
  if (!clientToken || clientToken !== req.session.csrfToken) {
    return res.status(403).json({ error: 'Token CSRF inválido ou ausente.' });
  }
  next();
}
app.use(csrfProtection);

// Admin credentials from environment variables
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'Mídia';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '$2a$10$5kgLXCqDdDXHqv0m990g2.czrL/wiBWSqGoP.FhQq8cYNJnYaLwvC';

// Stricter Rate Limiter for Login Endpoint
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login incorretas. Acesso bloqueado por 15 minutos.' }
});

// Authentication Middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.logged) {
    return next();
  }
  if (req.path.startsWith('/api/') || req.xhr || (req.headers.accept && req.headers.accept.indexOf('json') > -1)) {
    return res.status(401).json({ error: 'Não autorizado.' });
  }
  res.redirect('/login');
}

// Endpoints
app.post('/api/login', loginLimiter, (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
  }

  if (username === ADMIN_USERNAME && bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
    req.session.logged = true;
    req.session.role = 'admin';
    return res.json({ success: true });
  } else {
    return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    res.clearCookie('midia_session');
    res.clearCookie('XSRF-TOKEN');
    return res.json({ success: true });
  });
});

app.post('/api/catalog', requireAuth, (req, res) => {
  const newCatalog = req.body;
  if (!newCatalog || !newCatalog.categories) {
    return res.status(400).json({ error: 'Formato de catálogo inválido.' });
  }

  // Update catalog metadata timestamp
  const now = new Date();
  newCatalog.updatedAt = now.toISOString().split('T')[0];

  const catalogPath = path.join(__dirname, 'site', 'data', 'products.json');
  fs.writeFile(catalogPath, JSON.stringify(newCatalog, null, 2), (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao salvar o arquivo de catálogo no servidor.' });
    }
    return res.json({ success: true });
  });
});

const commentsFilePath = path.join(__dirname, 'private', 'comments.json');
const feedbacksFilePath = path.join(__dirname, 'private', 'feedbacks.json');

// Helper to escape HTML tags to prevent XSS
function escapeHTML(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Get comments for a specific product
app.get('/api/comments', (req, res) => {
  const { product } = req.query;
  if (!product) {
    return res.status(400).json({ error: 'Parâmetro de produto em falta.' });
  }

  fs.readFile(commentsFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao carregar comentários.' });
    }
    try {
      const allComments = JSON.parse(data || '{}');
      const productComments = allComments[product] || [];
      return res.json(productComments);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao processar comentários.' });
    }
  });
});

// Post a comment for a specific product
app.post('/api/comments', (req, res) => {
  const { productKey, name, rating, text } = req.body;

  if (!productKey || !name || !text || isNaN(rating)) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }

  const parsedRating = parseInt(rating);
  if (parsedRating < 1 || parsedRating > 5) {
    return res.status(400).json({ error: 'Avaliação inválida.' });
  }

  const sanitizedName = escapeHTML(name.trim());
  const sanitizedText = escapeHTML(text.trim());

  fs.readFile(commentsFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao salvar comentário.' });
    }

    try {
      const allComments = JSON.parse(data || '{}');
      if (!allComments[productKey]) {
        allComments[productKey] = [];
      }

      const newComment = {
        id: crypto.randomUUID(),
        name: sanitizedName,
        rating: parsedRating,
        text: sanitizedText,
        date: new Date().toISOString().split('T')[0]
      };

      allComments[productKey].push(newComment);

      fs.writeFile(commentsFilePath, JSON.stringify(allComments, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao gravar comentário.' });
        }
        return res.json({ success: true, comment: newComment });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao salvar comentário.' });
    }
  });
});

// Get general feedbacks
app.get('/api/feedbacks', (req, res) => {
  fs.readFile(feedbacksFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao carregar feedbacks.' });
    }
    try {
      const feedbacks = JSON.parse(data || '[]');
      return res.json(feedbacks);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao processar feedbacks.' });
    }
  });
});

// Post a general feedback
app.post('/api/feedbacks', (req, res) => {
  const { name, rating, text } = req.body;

  if (!name || !text || isNaN(rating)) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
  }

  const parsedRating = parseInt(rating);
  if (parsedRating < 1 || parsedRating > 5) {
    return res.status(400).json({ error: 'Avaliação inválida.' });
  }

  const sanitizedName = escapeHTML(name.trim());
  const sanitizedText = escapeHTML(text.trim());

  fs.readFile(feedbacksFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao salvar feedback.' });
    }

    try {
      const feedbacks = JSON.parse(data || '[]');
      const newFeedback = {
        id: crypto.randomUUID(),
        name: sanitizedName,
        rating: parsedRating,
        text: sanitizedText,
        date: new Date().toISOString().split('T')[0]
      };

      feedbacks.push(newFeedback);

      fs.writeFile(feedbacksFilePath, JSON.stringify(feedbacks, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao gravar feedback.' });
        }
        return res.json({ success: true, feedback: newFeedback });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao salvar feedback.' });
    }
  });
});

// Moderation API: Delete a product comment (requires auth)
app.delete('/api/comments/:productKey/:id', requireAuth, (req, res) => {
  const { productKey, id } = req.params;

  fs.readFile(commentsFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao ler comentários para exclusão.' });
    }

    try {
      const allComments = JSON.parse(data || '{}');
      if (!allComments[productKey]) {
        return res.status(404).json({ error: 'Produto não encontrado nos comentários.' });
      }

      const initialLength = allComments[productKey].length;
      allComments[productKey] = allComments[productKey].filter(c => c.id !== id);

      if (allComments[productKey].length === initialLength) {
        return res.status(404).json({ error: 'Comentário não encontrado.' });
      }

      fs.writeFile(commentsFilePath, JSON.stringify(allComments, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao remover comentário.' });
        }
        return res.json({ success: true });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao excluir comentário.' });
    }
  });
});

// Moderation API: Delete a general feedback (requires auth)
app.delete('/api/feedbacks/:id', requireAuth, (req, res) => {
  const { id } = req.params;

  fs.readFile(feedbacksFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao ler feedbacks para exclusão.' });
    }

    try {
      const feedbacks = JSON.parse(data || '[]');
      const initialLength = feedbacks.length;
      const filteredFeedbacks = feedbacks.filter(f => f.id !== id);

      if (filteredFeedbacks.length === initialLength) {
        return res.status(404).json({ error: 'Feedback não encontrado.' });
      }

      fs.writeFile(feedbacksFilePath, JSON.stringify(filteredFeedbacks, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao remover feedback.' });
        }
        return res.json({ success: true });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao excluir feedback.' });
    }
  });
});

// Moderation API: Reply to a product comment (requires auth)
app.post('/api/comments/:productKey/:id/reply', requireAuth, (req, res) => {
  const { productKey, id } = req.params;
  const { reply } = req.body;

  if (reply === undefined) {
    return res.status(400).json({ error: 'Resposta vazia ou inválida.' });
  }

  const sanitizedReply = escapeHTML(reply.trim());

  fs.readFile(commentsFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao carregar comentários.' });
    }

    try {
      const allComments = JSON.parse(data || '{}');
      if (!allComments[productKey]) {
        return res.status(404).json({ error: 'Produto não encontrado.' });
      }

      const comment = allComments[productKey].find(c => c.id === id);
      if (!comment) {
        return res.status(404).json({ error: 'Comentário não encontrado.' });
      }

      if (sanitizedReply === '') {
        delete comment.reply;
      } else {
        comment.reply = sanitizedReply;
      }

      fs.writeFile(commentsFilePath, JSON.stringify(allComments, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao salvar resposta.' });
        }
        return res.json({ success: true, comment });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao salvar resposta.' });
    }
  });
});

// Moderation API: Reply to a general feedback (requires auth)
app.post('/api/feedbacks/:id/reply', requireAuth, (req, res) => {
  const { id } = req.params;
  const { reply } = req.body;

  if (reply === undefined) {
    return res.status(400).json({ error: 'Resposta vazia ou inválida.' });
  }

  const sanitizedReply = escapeHTML(reply.trim());

  fs.readFile(feedbacksFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Erro ao carregar feedbacks.' });
    }

    try {
      const feedbacks = JSON.parse(data || '[]');
      const feedback = feedbacks.find(f => f.id === id);
      if (!feedback) {
        return res.status(404).json({ error: 'Feedback não encontrado.' });
      }

      if (sanitizedReply === '') {
        delete feedback.reply;
      } else {
        feedback.reply = sanitizedReply;
      }

      fs.writeFile(feedbacksFilePath, JSON.stringify(feedbacks, null, 2), (writeErr) => {
        if (writeErr) {
          console.error(writeErr);
          return res.status(500).json({ error: 'Erro ao salvar resposta.' });
        }
        return res.json({ success: true, feedback });
      });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: 'Erro ao salvar resposta.' });
    }
  });
});

// Moderation API: List all comments and feedbacks for the admin panel (requires auth)
app.get('/api/admin/moderation', requireAuth, (req, res) => {
  fs.readFile(commentsFilePath, 'utf8', (errComments, dataComments) => {
    if (errComments) {
      console.error(errComments);
      return res.status(500).json({ error: 'Erro ao carregar dados de moderação.' });
    }

    fs.readFile(feedbacksFilePath, 'utf8', (errFeedbacks, dataFeedbacks) => {
      if (errFeedbacks) {
        console.error(errFeedbacks);
        return res.status(500).json({ error: 'Erro ao carregar dados de moderação.' });
      }

      try {
        const comments = JSON.parse(dataComments || '{}');
        const feedbacks = JSON.parse(dataFeedbacks || '[]');
        return res.json({ comments, feedbacks });
      } catch (e) {
        console.error(e);
        return res.status(500).json({ error: 'Erro ao decodificar dados de moderação.' });
      }
    });
  });
});



// Serve public login page
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'site', 'login.html'));
});

// Serve private admin page only to authenticated sessions
app.get('/admin', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'private', 'admin.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'site', 'index.html'));
});

// Serve static public assets from 'site'
app.use(express.static(path.join(__dirname, 'site')));

// Handle 404
app.use((req, res) => {
  res.status(404).send('Página não encontrada.');
});

// Start Server
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
