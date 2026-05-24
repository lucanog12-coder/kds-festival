/**
 * KDS Festival — Servidor Principal
 * Node.js + Express + Socket.io com persistência em arquivo JSON
 */

const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const fs      = require('fs');
const path    = require('path');
const crypto  = require('crypto');

const app      = express();
const servidor = http.createServer(app);
const io       = new Server(servidor, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling']
});

const PORTA        = process.env.PORT || 3000;
const DIR_DATA     = path.join(__dirname, 'data');
const ARQUIVO      = path.join(DIR_DATA, 'estado.json');
const ARQUIVO_TEMP = path.join(DIR_DATA, 'estado.tmp.json');

// Estado em memória — sempre espelhado em disco
let estado = {
  pedidos_ativos:      [],
  pedidos_finalizados: [],
  contador: { inteiros: 0, metades: 0, viagens: 0 }
};

// ─── PERSISTÊNCIA ─────────────────────────────────────────────────────────────

function carregarEstado() {
  try {
    if (!fs.existsSync(DIR_DATA)) fs.mkdirSync(DIR_DATA, { recursive: true });

    if (fs.existsSync(ARQUIVO)) {
      const dados = JSON.parse(fs.readFileSync(ARQUIVO, 'utf8'));
      estado.pedidos_ativos      = dados.pedidos_ativos      || [];
      estado.pedidos_finalizados = dados.pedidos_finalizados || [];
      estado.contador            = dados.contador            || { inteiros: 0, metades: 0, viagens: 0 };
      console.log(`[OK] Estado restaurado: ${estado.pedidos_ativos.length} pedido(s) ativo(s), ` +
        `${estado.contador.inteiros + estado.contador.metades} hamburguer(es) vendido(s)`);
    } else {
      console.log('[OK] Nenhum estado anterior — iniciando do zero');
    }
  } catch (erro) {
    console.error('[ERRO] Falha ao carregar estado, iniciando do zero:', erro.message);
    estado = { pedidos_ativos: [], pedidos_finalizados: [], contador: { inteiros: 0, metades: 0, viagens: 0 } };
  }
}

function salvarEstado() {
  try {
    if (!fs.existsSync(DIR_DATA)) fs.mkdirSync(DIR_DATA, { recursive: true });
    const json = JSON.stringify(estado, null, 2);
    // Escrita segura: grava no .tmp e substitui atomicamente
    fs.writeFileSync(ARQUIVO_TEMP, json, 'utf8');
    try {
      fs.renameSync(ARQUIVO_TEMP, ARQUIVO);
    } catch {
      // No Windows o rename falha se o destino existe — fallback via cópia
      fs.copyFileSync(ARQUIVO_TEMP, ARQUIVO);
      try { fs.unlinkSync(ARQUIVO_TEMP); } catch {}
    }
  } catch (erro) {
    console.error('[ERRO] Falha ao salvar estado:', erro.message);
  }
}

// ─── SERVIDOR WEB ─────────────────────────────────────────────────────────────

app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (_req, res) => res.redirect('/garcom.html'));

// ─── WEBSOCKET ────────────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log(`[+] Conectado: ${socket.id}`);

  // Sincroniza o novo cliente com o estado atual (restaura pedidos e contadores)
  socket.emit('estado_inicial', {
    pedidos_ativos: estado.pedidos_ativos,
    contador:       estado.contador
  });

  // ── Novo pedido enviado pelo garçom ──────────────────────────────────────────
  socket.on('novo_pedido', (dados) => {
    if (!dados || !Array.isArray(dados.hamburgueres) || dados.hamburgueres.length === 0) {
      socket.emit('erro', { mensagem: 'Adicione ao menos um hamburguer antes de enviar.' });
      return;
    }

    const pedido = {
      id:          crypto.randomUUID(),
      nome:        (dados.nome || '').trim() || 'Sem nome',
      para_viagem: !!dados.para_viagem,
      criado_em:   new Date().toISOString(),
      hamburgueres: dados.hamburgueres.map(h => ({
        id:              crypto.randomUUID(),
        porcao:          h.porcao === 'METADE' ? 'METADE' : 'INTEIRO',
        sem_bacon:       !!h.sem_bacon,
        sem_pasta:       !!h.sem_pasta,
        sem_cebola:      !!h.sem_cebola,
        cortado_ao_meio: !!h.cortado_ao_meio
      }))
    };

    estado.pedidos_ativos.push(pedido);
    salvarEstado();
    io.emit('pedido_adicionado', pedido);

    console.log(`[+] Pedido: "${pedido.nome}" | ${pedido.hamburgueres.length} hamburguer(es)${pedido.para_viagem ? ' | VIAGEM' : ''}`);
  });

  // ── Pedido marcado como pronto pelo tablet ────────────────────────────────────
  socket.on('pedido_pronto', ({ id }) => {
    const idx = estado.pedidos_ativos.findIndex(p => p.id === id);
    if (idx === -1) { console.warn(`[AVISO] Pedido nao encontrado: ${id}`); return; }

    const pedido = estado.pedidos_ativos.splice(idx, 1)[0];
    pedido.finalizado_em = new Date().toISOString();
    estado.pedidos_finalizados.push(pedido);

    pedido.hamburgueres.forEach(h => {
      if (h.porcao === 'INTEIRO') estado.contador.inteiros++;
      else                        estado.contador.metades++;
    });
    if (pedido.para_viagem) estado.contador.viagens++;

    salvarEstado();
    io.emit('pedido_removido', { id: pedido.id, contador: { ...estado.contador } });

    console.log(`[v] Pronto: "${pedido.nome}" | ${estado.contador.inteiros}I + ${estado.contador.metades}M vendidos`);
  });

  socket.on('disconnect', () => console.log(`[-] Desconectado: ${socket.id}`));
});

// ─── INICIALIZAÇÃO ────────────────────────────────────────────────────────────

carregarEstado();

servidor.listen(PORTA, '0.0.0.0', () => {
  console.log('\n=========================================');
  console.log('   KDS FESTIVAL  --  Servidor rodando   ');
  console.log('=========================================');
  console.log(`  Porta: ${PORTA}`);
  console.log(`  Garcom:    http://SEU_IP:${PORTA}/garcom.html`);
  console.log(`  Cozinha:   http://SEU_IP:${PORTA}/tablet.html`);
  console.log(`  Relatorio: http://SEU_IP:${PORTA}/relatorio.html`);
  console.log('=========================================\n');
});
