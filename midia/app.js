document.addEventListener('DOMContentLoaded', async () => {
    // ======== STATE MANAGEMENT (Firebase/LocalStorage) ========
    const DB_KEY = 'midia_os_data';

    let state = {
        orders: [], sales: [], services: [], trash: [], user: null, osCounter: 1000,
        config: {
            nomeEmpresa: "MÍDIA INFORMÁTICA",
            subtitulo: "Manutenção de Computadores e Notebooks | Celular e Tablet",
            termosOS: "Atenção: A não retirada do aparelho no prazo de 30 dias serão acrescidos 10% do valor, após 60 dias implicará na venda do mesmo, para pagamento de gastos, (Artigo 6, item 3, do código de defesa do consumidor)."
        }
    };

    // Attempt to load from Firebase
    try {
        // Aguarda injetar o Firebase do module script (pequeno delay pra garantir)
        setTimeout(async () => {
             if (window.firebaseDb && window.firebaseGet && window.firebaseRef) {
                const dbRef = window.firebaseRef(window.firebaseDb, 'midia_state');
                const snapshot = await window.firebaseGet(dbRef);
                if (snapshot.exists()) {
                    state = snapshot.val();
                    // Garante que arrays vazios não virem undefined no JSON do Firebase
                    if(!state.orders) state.orders = [];
                    if(!state.sales) state.sales = [];
                    if(!state.services) state.services = [];
                    if(!state.trash) state.trash = [];
                    localStorage.setItem(DB_KEY, JSON.stringify(state)); // Backup local
                    renderAllTables();
                } else {
                    console.log("Banco Firebase vazio, iniciando do zero.");
                }
                
                // Realtime Listener opcional para multi-device instantâneo
                window.firebaseOnValue(dbRef, (snap) => {
                    if (snap.exists() && snap.val().lastSaveBy !== state.userDeviceID) {
                        state = snap.val();
                        if(!state.orders) state.orders = [];
                        if(!state.sales) state.sales = [];
                        if(!state.services) state.services = [];
                        if(!state.trash) state.trash = [];
                        renderAllTables();
                    }
                });
             } else {
                 loadFallback();
             }
        }, 500);
    } catch(e) {
        console.warn("Erro no Firebase. Carregando dados locais.");
        loadFallback();
    }

    function loadFallback() {
        const local = localStorage.getItem(DB_KEY);
        if (local) {
             state = JSON.parse(local);
             renderAllTables();
        }
    }

    // Identificador pro realtime não piscar a própria tela
    state.userDeviceID = Math.random().toString(36).substring(2, 10);

    async function saveState() {
        localStorage.setItem(DB_KEY, JSON.stringify(state)); // Backup local sempre
        try {
            if (window.firebaseDb && window.firebaseSet && window.firebaseRef) {
                state.lastSaveBy = state.userDeviceID;
                await window.firebaseSet(window.firebaseRef(window.firebaseDb, 'midia_state'), state);
            }
        } catch(e) {
            console.error("Erro ao salvar no Firebase.", e);
        }
    }

    // ======== AUTHENTICATION ========
    const loginScreen = document.getElementById('login-screen');
    const dashboardScreen = document.getElementById('dashboard-screen');
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');

    // Check login on load
    if (state.user === 'midia') {
        showDashboard();
    } else {
        showLogin();
    }

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = document.getElementById('username').value;
        const pass = document.getElementById('password').value;
        const remember = document.getElementById('remember').checked;

        if (user === 'midia' && pass === '333') {
            if (remember) {
                state.user = 'midia';
                saveState();
            }
            showDashboard();
            loginError.style.display = 'none';
        } else {
            loginError.style.display = 'block';
        }
    });

    logoutBtn.addEventListener('click', () => {
        state.user = null;
        saveState();
        showLogin();
    });

    function showLogin() {
        loginScreen.classList.add('active');
        dashboardScreen.classList.remove('active');
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    }

    function showDashboard() {
        loginScreen.classList.remove('active');
        dashboardScreen.classList.add('active');
        renderAllTables(); // Renderiza todas as tabelas
        loadConfig(); // Carrega configurações globais (Settings)
    }

    // ======== CONFIGURATIONS (Settings) ========
    const configForm = document.getElementById('config-form');
    function loadConfig() {
        if(!state.config) state.config = {
            nomeEmpresa: "MÍDIA INFORMÁTICA",
            subtitulo: "Manutenção de Computadores e Notebooks | Celular e Tablet",
            termosOS: "Atenção: A não retirada do aparelho no prazo de 30 dias serão acrescidos 10% do valor, após 60 dias implicará na venda do mesmo, para pagamento de gastos, (Artigo 6, item 3, do código de defesa do consumidor)."
        };
        document.getElementById('config-nome-empresa').value = state.config.nomeEmpresa;
        document.getElementById('config-subtitulo').value = state.config.subtitulo;
        document.getElementById('config-termos').value = state.config.termosOS;
    }

    configForm.addEventListener('submit', (e) => {
        e.preventDefault();
        state.config.nomeEmpresa = document.getElementById('config-nome-empresa').value;
        state.config.subtitulo = document.getElementById('config-subtitulo').value;
        state.config.termosOS = document.getElementById('config-termos').value;
        saveState();
        
        const successMsg = document.getElementById('config-success');
        successMsg.style.display = 'block';
        setTimeout(() => successMsg.style.display = 'none', 3000);
    });

    // ======== NAVIGATION ========
    const navItems = document.querySelectorAll('.nav-item');
    const modules = document.querySelectorAll('.module');
    const globalSearch = document.getElementById('global-search');
    let currentModule = 'module-celulares';

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            modules.forEach(mod => mod.classList.remove('active'));
            
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            
            document.querySelector('.bar-title').innerText = item.innerText;
            currentModule = targetId;

            // Filtra pesquisa ao mudar aba
            if(globalSearch.value) renderAllTables(globalSearch.value.toLowerCase());
        });
    });

    globalSearch.addEventListener('input', (e) => {
        renderAllTables(e.target.value.toLowerCase());
    });


    // ======== MODALS CONTROL ========
    const osModal = document.getElementById('os-modal');
    const vendaModal = document.getElementById('venda-modal');
    const precoModal = document.getElementById('preco-modal');

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            osModal.classList.remove('active');
            vendaModal.classList.remove('active');
            precoModal.classList.remove('active');
        });
    });


    // ======== NEW OS ========
    const btnNewOS = document.getElementById('btn-new-os');
    const osForm = document.getElementById('os-form');
    const osFotoInput = document.getElementById('os-foto');
    const osFotoPreview = document.getElementById('os-foto-preview');
    let currentFotoB64 = "";

    btnNewOS.addEventListener('click', () => {
        osForm.reset();
        document.getElementById('os-id').value = '';
        document.getElementById('os-numero').value = state.osCounter;
        
        // Seta data de hoje por padrão
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('os-data-entrada').value = today;

        // Define tipo baseado na aba ativa
        const type = currentModule === 'module-computadores' ? 'computador' : 'celular';
        document.getElementById('os-type').value = type;
        
        document.getElementById('modal-os-title').innerText = type === 'computador' ? 'Nova OS - Computador' : 'Nova OS - Celular/Tablet';
        
        osFotoPreview.src = "";
        osFotoPreview.style.display = "none";
        currentFotoB64 = "";

        osModal.classList.add('active');
    });

    // Preview and Convert Image
    osFotoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (readerEvent) => {
                currentFotoB64 = readerEvent.target.result;
                osFotoPreview.src = currentFotoB64;
                osFotoPreview.style.display = "block";
            };
            reader.readAsDataURL(file);
        }
    });

    osForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('os-id').value;
        
        const osData = {
            id: id ? id : 'os_' + Date.now(),
            type: document.getElementById('os-type').value,
            numero: id ? document.getElementById('os-numero').value : state.osCounter++,
            status: id ? getOrderStatus(id) : 'Aberto',
            
            // P1 and Basics
            dataEntrada: document.getElementById('os-data-entrada').value,
            prevSaida: document.getElementById('os-prev-saida').value,
            cliente: document.getElementById('os-cliente').value,
            tel1: document.getElementById('os-tel1').value,
            cpf: document.getElementById('os-cpf').value,
            
            // Aparelho
            modelo: document.getElementById('os-modelo').value,
            senha: document.getElementById('os-senha').value,
            defeito: document.getElementById('os-defeito').value,
            detalhes: document.getElementById('os-detalhes').value,
            
            // P2 (Interno/Status)
            valor: document.getElementById('os-valor').value,
            laudo: document.getElementById('os-laudo').value,
            
            foto: currentFotoB64
        };

        if (id) {
            const idx = state.orders.findIndex(o => o.id === id);
            // Overwrite and maintain the selected internally status from dropdown
            osData.status = document.getElementById('os-status-interno').value;
            state.orders[idx] = osData;
        } else {
            // New is explicitly set to status
            state.orders.push(osData);
        }

        saveState();
        renderAllTables();
        osModal.classList.remove('active');
    });

    function getOrderStatus(id) {
        const order = state.orders.find(o => o.id === id);
        return order ? order.status : 'Aberto';
    }


    // ======== NEW VENDAS ========
    const btnNewVenda = document.getElementById('btn-new-venda');
    const vendaForm = document.getElementById('venda-form');

    btnNewVenda.addEventListener('click', () => {
        vendaForm.reset();
        document.getElementById('venda-id').value = '';
        vendaModal.classList.add('active');
    });

    vendaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('venda-id').value;
        
        // Auto Date
        const today = new Date().toLocaleDateString('pt-BR');
        
        const vendaData = {
            id: id ? id : 'v_' + Date.now(),
            data: today,
            produto: document.getElementById('venda-produto').value,
            valor: parseFloat(document.getElementById('venda-valor').value)
        };

        if (id) {
            const idx = state.sales.findIndex(o => o.id === id);
            state.sales[idx] = vendaData;
        } else {
            state.sales.push(vendaData);
        }

        saveState();
        renderAllTables();
        vendaModal.classList.remove('active');
    });

    // ======== NEW PREÇO LIST ========
    const btnNewPreco = document.getElementById('btn-new-preco');
    const precoForm = document.getElementById('preco-form');

    btnNewPreco.addEventListener('click', () => {
        precoForm.reset();
        document.getElementById('preco-id').value = '';
        precoModal.classList.add('active');
    });

    precoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('preco-id').value;
        const precoData = {
            id: id ? id : 'p_' + Date.now(),
            servico: document.getElementById('preco-servico').value,
            valor: parseFloat(document.getElementById('preco-valor').value)
        };

        if (id) {
            const idx = state.services.findIndex(o => o.id === id);
            state.services[idx] = precoData;
        } else {
            state.services.push(precoData);
        }

        saveState();
        renderAllTables();
        precoModal.classList.remove('active');
    });


    // ======== RENDER TABLES ========
    function renderAllTables(filter = "") {
        renderOSTables(filter);
        renderVendasTable();
        renderPrecosTable();
        renderTrashTable();
    }

    // Formatter Date DD/MM/YYYY
    function formatDateBr(isoDate) {
        if(!isoDate) return "";
        const parts = isoDate.split('-');
        if(parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
        return isoDate;
    }

    function renderOSTables(filter) {
        const tCelulares = document.querySelector('#celulares-table tbody');
        const tComputadores = document.querySelector('#computadores-table tbody');
        
        tCelulares.innerHTML = '';
        tComputadores.innerHTML = '';

        state.orders.forEach(order => {
            if (filter && !order.cliente.toLowerCase().includes(filter) && !order.numero.toString().includes(filter)) {
                return;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${order.numero}</td>
                <td><strong>${order.cliente}</strong></td>
                <td>${order.modelo || ''}</td>
                <td>${formatDateBr(order.dataEntrada)}</td>
                <td><span class="status-badge ${order.status === 'Aberto' ? 'status-aberto' : 'status-finalizado'}">${order.status}</span></td>
                <td>
                    <i class="fa-solid fa-print action-icon print" title="Imprimir OS" onclick="printOS('${order.id}')"></i>
                    <i class="fa-solid fa-pen action-icon edit" title="Editar" onclick="editOS('${order.id}')"></i>
                    <i class="fa-solid fa-trash action-icon delete" title="Excluir" onclick="moveToTrash('${order.id}', 'OS')"></i>
                </td>
            `;

            if (order.type === 'celular') {
                tCelulares.appendChild(tr);
            } else {
                tComputadores.appendChild(tr);
            }
        });
    }

    function renderVendasTable() {
        const tbody = document.querySelector('#vendas-table tbody');
        tbody.innerHTML = '';
        state.sales.forEach(venda => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${venda.data}</td>
                <td>${venda.produto}</td>
                <td>R$ ${venda.valor.toFixed(2).replace('.', ',')}</td>
                <td>
                     <i class="fa-solid fa-pen action-icon edit" title="Editar" onclick="editVenda('${venda.id}')"></i>
                     <i class="fa-solid fa-trash action-icon delete" title="Excluir" onclick="moveToTrash('${venda.id}', 'Venda')"></i>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderPrecosTable() {
        const tbody = document.querySelector('#precos-table tbody');
        tbody.innerHTML = '';
        state.services.forEach(serv => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${serv.servico}</td>
                <td>R$ ${serv.valor.toFixed(2).replace('.', ',')}</td>
                <td>
                    <i class="fa-solid fa-pen action-icon edit" title="Editar" onclick="editPreco('${serv.id}')"></i>
                    <i class="fa-solid fa-trash action-icon delete" title="Excluir" onclick="moveToTrash('${serv.id}', 'Serviço')"></i>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderTrashTable() {
        const tbody = document.querySelector('#lixeira-table tbody');
        tbody.innerHTML = '';
        state.trash.forEach(item => {
            let detail = "";
            if(item.type === 'OS') detail = `OS #${item.data.numero} - ${item.data.cliente}`;
            if(item.type === 'Venda') detail = `Venda: ${item.data.produto}`;
            if(item.type === 'Serviço') detail = `Serviço: ${item.data.servico}`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><span class="status-badge" style="background:#333">${item.type}</span></td>
                <td>${item.deletedAt}</td>
                <td>${detail}</td>
                <td>
                    <i class="fa-solid fa-rotate-left action-icon restore" title="Restaurar" onclick="restoreTrash('${item.id}')"></i>
                    <i class="fa-solid fa-xmark action-icon delete" title="Excluir Definitivo" onclick="deletePermanent('${item.id}')"></i>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }

    // ======== ACTIONS EXPOSED TO WINDOW ========

    window.editOS = (id) => {
        const order = state.orders.find(o => o.id === id);
        if(!order) return;

        document.getElementById('os-id').value = order.id;
        document.getElementById('os-type').value = order.type;
        document.getElementById('os-numero').value = order.numero;
        document.getElementById('modal-os-title').innerText = `Editar OS #${order.numero}`;

        // Fill form
        document.getElementById('os-data-entrada').value = order.dataEntrada;
        document.getElementById('os-prev-saida').value = order.prevSaida;
        document.getElementById('os-cliente').value = order.cliente;
        document.getElementById('os-tel1').value = order.tel1;
        document.getElementById('os-cpf').value = order.cpf;
        
        document.getElementById('os-modelo').value = order.modelo;
        document.getElementById('os-senha').value = order.senha;
        document.getElementById('os-defeito').value = order.defeito;
        document.getElementById('os-detalhes').value = order.detalhes;
        
        document.getElementById('os-valor').value = order.valor || '';
        if(order.status) {
            document.getElementById('os-status-interno').value = order.status;
        }
        document.getElementById('os-laudo').value = order.laudo || '';

        currentFotoB64 = order.foto || "";
        if(currentFotoB64) {
            osFotoPreview.src = currentFotoB64;
            osFotoPreview.style.display = 'block';
        } else {
            osFotoPreview.src = "";
            osFotoPreview.style.display = 'none';
        }

        osModal.classList.add('active');
    };

    window.editVenda = (id) => {
        const venda = state.sales.find(o => o.id === id);
        if(!venda) return;
        document.getElementById('venda-id').value = venda.id;
        document.getElementById('venda-produto').value = venda.produto;
        document.getElementById('venda-valor').value = venda.valor;
        vendaModal.classList.add('active');
    };

    window.editPreco = (id) => {
        const serv = state.services.find(o => o.id === id);
        if(!serv) return;
        document.getElementById('preco-id').value = serv.id;
        document.getElementById('preco-servico').value = serv.servico;
        document.getElementById('preco-valor').value = serv.valor;
        precoModal.classList.add('active');
    };

    window.toggleStatus = (id) => {
        // Obsoleto mas mantido para fallback
        const idx = state.orders.findIndex(o => o.id === id);
        if (idx !== -1) {
            state.orders[idx].status = state.orders[idx].status === 'Aberto' ? 'Entregue' : 'Aberto';
            saveState();
            renderAllTables();
        }
    }

    // Move to Trash
    window.moveToTrash = (id, type) => {
        if(!confirm(`Tem certeza que deseja enviar para a lixeira?`)) return;

        let deletedItem;
        if(type === 'OS') {
            const idx = state.orders.findIndex(o => o.id === id);
            deletedItem = state.orders.splice(idx, 1)[0];
        } else if (type === 'Venda') {
            const idx = state.sales.findIndex(o => o.id === id);
            deletedItem = state.sales.splice(idx, 1)[0];
        } else if (type === 'Serviço') {
            const idx = state.services.findIndex(o => o.id === id);
            deletedItem = state.services.splice(idx, 1)[0];
        }

        state.trash.push({
            id: 't_' + Date.now(),
            originalId: deletedItem.id,
            type: type,
            data: deletedItem,
            deletedAt: new Date().toLocaleDateString('pt-BR')
        });

        saveState();
        renderAllTables();
    };

    window.restoreTrash = (id) => {
        const idx = state.trash.findIndex(t => t.id === id);
        if (idx !== -1) {
            const item = state.trash.splice(idx, 1)[0];
            if(item.type === 'OS') state.orders.push(item.data);
            if(item.type === 'Venda') state.sales.push(item.data);
            if(item.type === 'Serviço') state.services.push(item.data);
            
            saveState();
            renderAllTables();
        }
    };

    window.deletePermanent = (id) => {
        if(!confirm('Excluir permanentemente?')) return;
        const idx = state.trash.findIndex(t => t.id === id);
        if (idx !== -1) {
            state.trash.splice(idx, 1);
            saveState();
            renderAllTables();
        }
    };

    // ======== PRINT LOGIC ========
    const setVal = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.innerText = text;
    };
    const setHtml = (id, html) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    };

    window.printOS = (id) => {
        const order = state.orders.find(o => o.id === id);
        if(!order) return;

        // Header Config Inject
        setVal('print-nome-empresa', state.config.nomeEmpresa || 'MÍDIA INFORMÁTICA');
        setVal('print-subtitulo', state.config.subtitulo || 'Manutenção de Computadores e Notebooks | Celular e Tablet');
        setVal('print-nome-empresa-2', state.config.nomeEmpresa || 'MÍDIA INFORMÁTICA');
        setVal('print-subtitulo-2', state.config.subtitulo || 'Manutenção de Computadores e Notebooks | Celular e Tablet');

        setHtml('p1-condicoes', (state.config.termosOS || 'A não retirada do aparelho...').replace(/\n/g, "<br>"));
        setHtml('p2-condicoes', (state.config.termosOS || 'A não retirada do aparelho...').replace(/\n/g, "<br>"));

        // Populate Print Area (1st VIA)
        setVal('p1-data-entrada', order.dataEntrada ? formatDateBr(order.dataEntrada) : '');
        setVal('p1-prev-saida', order.prevSaida ? formatDateBr(order.prevSaida) : '');
        setVal('p1-cliente', order.cliente || '');
        setVal('p1-os', order.numero);
        
        setVal('p1-cpf', order.cpf || '');
        setVal('p1-tel1', order.tel1 || '');

        setVal('p1-modelo', order.modelo || '');
        setVal('p1-detalhes', order.detalhes || '');
        setVal('p1-defeito', order.defeito || '');
        setVal('p1-senha', order.senha || '');
        
        setVal('p1-servico-desc', '-');
        setVal('p1-valor', order.valor ? `R$ ${order.valor}` : '');
        setVal('p1-total', order.valor ? `R$ ${order.valor}` : '');

        // Populate 2nd VIA
        setVal('p2-data-entrada', order.dataEntrada ? formatDateBr(order.dataEntrada) : '');
        setVal('p2-prev-saida', order.prevSaida ? formatDateBr(order.prevSaida) : '');
        setVal('p2-cliente', order.cliente || '');
        setVal('p2-os', order.numero);
        
        setVal('p2-cpf', order.cpf || '');
        setVal('p2-tel1', order.tel1 || '');

        setVal('p2-modelo', order.modelo || '');
        setVal('p2-detalhes', order.detalhes || '');
        setVal('p2-senha', order.senha || '');
        setVal('p2-valor', order.valor ? `R$ ${order.valor}` : '');

        // Internals
        setVal('p2-defeito', order.defeito || '');
        setVal('p2-laudo', order.laudo || '');
        
        setVal('p2-servico-desc', '-');
        setVal('p2-valor', order.valor ? `R$ ${order.valor}` : '');
        setVal('p2-total', order.valor ? `R$ ${order.valor}` : '');

        // Image handling for print
        const printImg = document.getElementById('print-os-foto');
        if (printImg) {
            if (order.foto) {
                printImg.src = order.foto;
                printImg.style.display = 'block';
            } else {
                printImg.src = '';
                printImg.style.display = 'none';
            }
        }

        // Trigger Browser Print Dialogue
        window.print();
    };

});
