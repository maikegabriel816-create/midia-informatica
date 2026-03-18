import re

html_via_1 = """
        <!-- 1ª VIA CLIENTE -->
        <div class="via">
            <div class="print-header-box border-box spacer-small">
                <div class="logo-flex" style="justify-content: center; padding: 10px;">
                    <i class="fa-solid fa-desktop" style="font-size: 38px; color: #ff6600; margin-right: 5px;"></i>
                    <i class="fa-solid fa-mobile-screen" style="font-size: 26px; color: #ff6600; position: absolute; margin-left: 10px; margin-top: 15px; background: #fff;"></i>
                    <div class="logo-text" style="margin-left: 20px;">
                        <strong id="print-nome-empresa" style="font-size: 28px; font-weight: 900; letter-spacing: 1px;">MÍDIA</strong><br>
                        <span id="print-subtitulo" style="font-size: 16px; font-weight: 800;">INFORMÁTICA</span>
                    </div>
                </div>
            </div>

            <div class="print-info-row" style="margin-top: 10px; display: flex; justify-content: space-between; padding: 0 10px;">
                <span><i class="fa-regular fa-square" style="font-size:16px;"></i> PEDIDO:</span>
                <span><i class="fa-regular fa-square" style="font-size:16px;"></i> ORÇAMENTO:</span>
                <span>___/___/_____</span>
                <span style="font-weight: bold; font-size: 14px;">Nº .: <span id="p1-os"></span></span>
            </div>

            <div class="print-block spacer-small border-box" style="padding: 5px; border: 1px solid #000; border-radius: 6px;">
                <div class="linha" style="margin-bottom: 5px;">Nome: <strong id="p1-cliente"></strong> <span style="float: right;">Telefone: <strong id="p1-tel1"></strong></span></div>
                <div class="linha" style="margin-bottom: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Endereço: </div>
                <div class="linha" style="margin-bottom: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Cidade: <span style="float: right;">CPF/ CNPJ: <strong id="p1-cpf"></strong></span></div>
                <div class="linha" style="border-bottom: 1px dashed #ccc; padding-bottom: 2px;">E-mail: </div>
            </div>

            <div style="display: flex; gap: 5px; margin-top: 10px;">
                <div class="print-block border-box" style="flex: 1.2; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div class="linha">Tem NFe: &nbsp;<i class="fa-regular fa-square"></i> Sim &nbsp; <i class="fa-regular fa-square"></i> Não</div>
                    <div class="linha" style="margin-top: 5px;">Garantia: &nbsp;&nbsp;<i class="fa-regular fa-square"></i> Sim &nbsp; <i class="fa-regular fa-square"></i> Não</div>
                </div>
                <div class="print-block border-box" style="flex: 2; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div class="linha" style="border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Modelo: <strong id="p1-modelo"></strong></div>
                    <div class="linha" style="margin-top: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">IMEI: <span style="display:inline-block; width:40%;"></span> IMEI:</div>
                </div>
            </div>

            <div class="checkbox-grid spacer-small" style="display: flex; justify-content: space-between; padding: 10px 10px 0 10px;">
                <div><i class="fa-regular fa-square"></i> Arranhado</div>
                <div><i class="fa-regular fa-square"></i> Desligado</div>
                <div><i class="fa-regular fa-square"></i> Sem Chip</div>
                <div><i class="fa-regular fa-square"></i> Outros: <span style="display:inline-block; border-bottom: 1px solid #000; width: 120px;"></span></div>
            </div>
            <div class="checkbox-grid" style="display: flex; justify-content: space-between; padding: 0 10px 10px 10px; border-bottom: 1px solid #000; margin-bottom: 10px;">
                <div><i class="fa-regular fa-square"></i> Trincado</div>
                <div><i class="fa-regular fa-square"></i> Sem bateria</div>
                <div><i class="fa-regular fa-square"></i> Sem Cartão</div>
                <div><span style="display:inline-block; border-bottom: 1px solid #000; width: 180px;"></span></div>
            </div>

            <div style="display: flex; gap: 5px;">
                <div class="print-block border-box" style="flex: 3; min-height: 100px; padding: 10px; border: 1px solid #000; border-radius: 6px;">
                    <div style="font-weight: bold; margin-bottom: 5px; font-size: 13px;">Defeito relatado pelo cliente:</div>
                    <div id="p1-defeito" style="font-size: 12px; line-height: 1.4;"></div>
                </div>
                <div class="print-block border-box" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div style="font-weight: bold; text-align: left; width: 100%; font-size: 13px; padding-left: 5px;">Senha: <span id="p1-senha" style="font-weight:normal; font-size:11px;"></span></div>
                    <div class="dot-pattern" style="margin-top: 10px; line-height: 1.5; text-align: center; letter-spacing: 8px; font-size: 18px; color: #333;">
                        <span>●</span><span>●</span><span>●</span><br>
                        <span>●</span><span>●</span><span>●</span><br>
                        <span>●</span><span>●</span><span>●</span>
                    </div>
                </div>
            </div>

            <table class="print-item-table spacer-small" style="width: 100%; border-collapse: collapse; text-align: left; margin-top: 10px; border: 1px solid #000; border-radius: 6px;">
                <thead>
                    <tr>
                        <th style="width: 10%; border: 1px solid #000; padding: 8px;">QNT.</th>
                        <th style="width: 55%; border: 1px solid #000; padding: 8px;">DESCRIÇÃO DO PRODUTO/ SERVIÇO</th>
                        <th style="width: 20%; border: 1px solid #000; padding: 8px;">VALOR UNITÁRIO</th>
                        <th style="width: 15%; border: 1px solid #000; padding: 8px;">TOTAL</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td id="p1-servico-desc" style="border: 1px solid #000; padding-left: 5px; font-weight: bold;"></td><td style="border: 1px solid #000;"></td><td id="p1-valor" style="border: 1px solid #000; font-weight: bold; text-align: right; padding-right: 5px;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                </tbody>
            </table>

            <div class="print-block spacer-small" style="display: flex; justify-content: space-between; padding: 15px 10px; font-size: 14px; border: 1px solid #000; border-radius: 6px; margin-top: 10px;">
                <div>ENTRADA: <span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
                <div>RESTANTE: <span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
                <div>TOTAL: <strong id="p1-total"></strong><span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
            </div>

            <div class="print-termos-box spacer-small" style="border: 1px dashed #000; padding: 15px 10px; border-radius: 8px; margin-top: 10px;">
                <div style="text-align: center; font-weight: bold; font-size: 10px; margin-bottom: 5px;">TERMOS DE SERVIÇO</div>
                <div id="p1-condicoes" style="text-align: center; font-size: 10px; font-weight: bold; line-height: 1.2;"></div>
                <div style="margin-top: 35px; font-size: 14px; display: flex; align-items: center;">
                    ASSINATURA DO CLIENTE: <span style="flex: 1; border-bottom: 1px solid #000; margin-left: 10px;"></span>
                </div>
            </div>

            <hr class="cut-line" style="border-top: 1px dashed #000; margin: 25px 0;">
        </div>
"""

html_via_2 = """
        <!-- 2ª VIA INTERNA -->
        <div class="via">
            <div class="print-header-box border-box spacer-small">
                <div class="logo-flex" style="justify-content: center; padding: 10px;">
                    <i class="fa-solid fa-desktop" style="font-size: 38px; color: #ff6600; margin-right: 5px;"></i>
                    <i class="fa-solid fa-mobile-screen" style="font-size: 26px; color: #ff6600; position: absolute; margin-left: 10px; margin-top: 15px; background: #fff;"></i>
                    <div class="logo-text" style="margin-left: 20px;">
                        <strong id="print-nome-empresa-2" style="font-size: 28px; font-weight: 900; letter-spacing: 1px;">MÍDIA</strong><br>
                        <span id="print-subtitulo-2" style="font-size: 16px; font-weight: 800;">INFORMÁTICA</span>
                    </div>
                </div>
            </div>

            <div class="print-info-row" style="margin-top: 10px; display: flex; justify-content: space-between; padding: 0 10px;">
                <span><i class="fa-regular fa-square" style="font-size:16px;"></i> PEDIDO:</span>
                <span><i class="fa-regular fa-square" style="font-size:16px;"></i> ORÇAMENTO:</span>
                <span>___/___/_____</span>
                <span style="font-weight: bold; font-size: 14px;">Nº .: <span id="p2-os"></span></span>
            </div>

            <div class="print-block spacer-small border-box" style="padding: 5px; border: 1px solid #000; border-radius: 6px;">
                <div class="linha" style="margin-bottom: 5px;">Nome: <strong id="p2-cliente"></strong> <span style="float: right;">Telefone: <strong id="p2-tel1"></strong></span></div>
                <div class="linha" style="margin-bottom: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Endereço: </div>
                <div class="linha" style="margin-bottom: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Cidade: <span style="float: right;">CPF/ CNPJ: <strong id="p2-cpf"></strong></span></div>
                <div class="linha" style="border-bottom: 1px dashed #ccc; padding-bottom: 2px;">E-mail: </div>
            </div>

            <div style="display: flex; gap: 5px; margin-top: 10px;">
                <div class="print-block border-box" style="flex: 1.2; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div class="linha">Tem NFe: &nbsp;<i class="fa-regular fa-square"></i> Sim &nbsp; <i class="fa-regular fa-square"></i> Não</div>
                    <div class="linha" style="margin-top: 5px;">Garantia: &nbsp;&nbsp;<i class="fa-regular fa-square"></i> Sim &nbsp; <i class="fa-regular fa-square"></i> Não</div>
                </div>
                <div class="print-block border-box" style="flex: 2; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div class="linha" style="border-bottom: 1px dashed #ccc; padding-bottom: 2px;">Modelo: <strong id="p2-modelo"></strong></div>
                    <div class="linha" style="margin-top: 5px; border-bottom: 1px dashed #ccc; padding-bottom: 2px;">IMEI: <span style="display:inline-block; width:40%;"></span> IMEI:</div>
                </div>
            </div>

            <div class="checkbox-grid spacer-small" style="display: flex; justify-content: space-between; padding: 10px 10px 0 10px;">
                <div><i class="fa-regular fa-square"></i> Arranhado</div>
                <div><i class="fa-regular fa-square"></i> Desligado</div>
                <div><i class="fa-regular fa-square"></i> Sem Chip</div>
                <div><i class="fa-regular fa-square"></i> Outros: <span style="display:inline-block; border-bottom: 1px solid #000; width: 120px;"></span></div>
            </div>
            <div class="checkbox-grid" style="display: flex; justify-content: space-between; padding: 0 10px 10px 10px; border-bottom: 1px solid #000; margin-bottom: 10px;">
                <div><i class="fa-regular fa-square"></i> Trincado</div>
                <div><i class="fa-regular fa-square"></i> Sem bateria</div>
                <div><i class="fa-regular fa-square"></i> Sem Cartão</div>
                <div><span style="display:inline-block; border-bottom: 1px solid #000; width: 180px;"></span></div>
            </div>

            <div style="display: flex; gap: 5px;">
                <div class="print-block border-box" style="flex: 3; min-height: 100px; padding: 10px; border: 1px solid #000; border-radius: 6px;">
                    <div style="font-weight: bold; margin-bottom: 5px; font-size: 13px;">Defeito relatado pelo cliente:</div>
                    <div id="p2-defeito" style="font-size: 12px; line-height: 1.4;"></div>
                    <div style="font-weight: bold; margin-bottom: 5px; font-size: 13px; margin-top: 10px;">Laudo Interno:</div>
                    <div id="p2-laudo" style="font-size: 12px; line-height: 1.4; color: #000; font-weight: bold;"></div>
                </div>
                <div class="print-block border-box" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 5px; border: 1px solid #000; border-radius: 6px;">
                    <div style="font-weight: bold; text-align: left; width: 100%; font-size: 13px; padding-left: 5px;">Senha: <span id="p2-senha" style="font-weight:normal; font-size:11px;"></span></div>
                    <div class="dot-pattern" style="margin-top: 10px; line-height: 1.5; text-align: center; letter-spacing: 8px; font-size: 18px; color: #333;">
                        <span>●</span><span>●</span><span>●</span><br>
                        <span>●</span><span>●</span><span>●</span><br>
                        <span>●</span><span>●</span><span>●</span>
                    </div>
                </div>
            </div>

            <table class="print-item-table spacer-small" style="width: 100%; border-collapse: collapse; text-align: left; margin-top: 10px; border: 1px solid #000; border-radius: 6px;">
                <thead>
                    <tr>
                        <th style="width: 10%; border: 1px solid #000; padding: 8px;">QNT.</th>
                        <th style="width: 55%; border: 1px solid #000; padding: 8px;">DESCRIÇÃO DO PRODUTO/ SERVIÇO</th>
                        <th style="width: 20%; border: 1px solid #000; padding: 8px;">VALOR UNITÁRIO</th>
                        <th style="width: 15%; border: 1px solid #000; padding: 8px;">TOTAL</th>
                    </tr>
                </thead>
                <tbody>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td id="p2-servico-desc" style="border: 1px solid #000; padding-left: 5px; font-weight: bold;"></td><td style="border: 1px solid #000;"></td><td id="p2-valor" style="border: 1px solid #000; font-weight: bold; text-align: right; padding-right: 5px;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                    <tr><td style="border: 1px solid #000; height: 25px;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td><td style="border: 1px solid #000;"></td></tr>
                </tbody>
            </table>

            <div class="print-block spacer-small" style="display: flex; justify-content: space-between; padding: 15px 10px; font-size: 14px; border: 1px solid #000; border-radius: 6px; margin-top: 10px;">
                <div>ENTRADA: <span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
                <div>RESTANTE: <span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
                <div>TOTAL: <strong id="p2-total"></strong><span style="display:inline-block; border-bottom: 1px solid #000; width: 100px;"></span></div>
            </div>

            <div class="print-termos-box spacer-small" style="border: 1px dashed #000; padding: 15px 10px; border-radius: 8px; margin-top: 10px;">
                <div style="text-align: center; font-weight: bold; font-size: 10px; margin-bottom: 5px;">VIA INTERNA DA ASSISTÊNCIA</div>
                
                <div style="margin-top: 35px; font-size: 14px; display: flex; align-items: center;">
                    TÉCNICO: <span style="flex: 1; border-bottom: 1px solid #000; margin-left: 10px;"></span>
                </div>
                <!-- Box para foto -->
                <div style="display: flex; justify-content: center; margin-top: 10px;">
                   <img id="print-os-foto" src="" style="max-height: 50px; display: none; border: 1px solid #ccc;">
                </div>
            </div>
        </div>
"""

with open(r'c:\Users\Administrator\Desktop\midia\index.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace block 1
block1_start = content.find('<!-- 1ª VIA CLIENTE -->')
block1_end = content.find('<!-- 2ª VIA INTERNA -->')
content = content[:block1_start] + html_via_1 + content[block1_end:]

# Replace block 2
block2_start = content.find('<!-- 2ª VIA INTERNA -->')
block2_end = content.find('</div>\n    </div>\n\n\n    <script src="app.js"></script>')
if block2_end == -1:
    block2_end = content.find('    </div>\n\n\n    <script src="app.js"></script>')

content = content[:block2_start] + html_via_2 + content[block2_end:]

with open(r'c:\Users\Administrator\Desktop\midia\index.html', 'w', encoding='utf-8') as f:
    f.write(content)
print("done")
