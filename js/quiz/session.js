// Uma partida de um nível: desenha cada desafio, repassa as respostas ao tipo certo e acumula os pontos.
import { $, esc, reduzMovimento } from '../core/ui.js';
import { pararMapa } from './map.js';
import { rotuloModulo } from './treino.js';
import { formatarTempo } from './simulado.js';
import pergunta from './types/pergunta.js';
import ligar from './types/ligar.js';
import classificar from './types/classificar.js';
import ordenar from './types/ordenar.js';
import numero from './types/numero.js';

const TIPOS = { pergunta, ligar, classificar, ordenar, numero };

export function criarSessao(ctx, aoTerminar, aoResponder = () => {}) {
  const { app } = ctx;
  let run = null; // { nivel, i, pts, acertos, erros, fim, est }
  let relogio = null; // simulado: contagem regressiva
  const pararRelogio = () => { if (relogio) clearInterval(relogio); relogio = null; };

  const atual = () => run.nivel.desafios[run.i];
  /** tropeco(texto): o tipo de desafio registra um erro com o motivo, mostrado no retorno junto da explicação. */
  const api = { finalizar, tropeco: t => { if (run && !run.tropecos.includes(t)) run.tropecos.push(t); } };

  function iniciar(nivel) {
    if (!nivel || !nivel.desafios) return;
    pararMapa();
    pararRelogio();
    run = { nivel, i: 0, pts: 0, acertos: 0, perfeitas: 0, inicio: Date.now() };
    telaDesafio();
    if (nivel.limiteSeg) {
      relogio = setInterval(() => {
        if (!run) return pararRelogio();
        const resta = Math.max(0, nivel.limiteSeg - Math.floor((Date.now() - run.inicio) / 1000));
        const el = document.getElementById('relogio');
        if (el) { el.textContent = `⏱ ${formatarTempo(resta)}`; el.classList.toggle('acabando', resta <= 60); }
        if (resta === 0) { pararRelogio(); run.esgotado = true; const r = run; aoTerminar(r); }
      }, 1000);
    }
  }

  function telaDesafio() {
    const q = atual();
    const total = run.nivel.desafios.length;
    run.erros = 0;
    run.fim = false;
    run.est = {};
    run.tropecos = [];
    app.innerHTML = `
      <section class="band"><div class="jogo">
        <div class="barra">
          <button class="btn-sec" data-acao="mapa">← Mapa</button>
          <div><b>${run.nivel.revisao ? '' : `Nível ${run.nivel.id} · `}${esc(run.nivel.nome)}</b>
            <div class="prog" role="progressbar" aria-label="Progresso no nível" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${run.i}"><i style="width:${run.i / total * 100}%"></i></div></div>
          ${run.nivel.limiteSeg ? `<span class="pts relogio" id="relogio" role="timer" aria-label="Tempo restante">⏱ ${formatarTempo(Math.max(0, run.nivel.limiteSeg - Math.floor((Date.now() - run.inicio) / 1000)))}</span>` : `<span class="pts">${run.pts} pts</span>`}
        </div>
        <article class="painel card">
          <p class="tipo">${TIPOS[q.tipo].rotulo} · ${run.i + 1} de ${total}</p>
          ${Number.isInteger(q.modulo) && ctx.catalogo?.modulos?.length ? `<p class="modulo-curso">${esc(rotuloModulo(ctx.catalogo.modulos, q.modulo))}</p>` : ''}
          <h2>${esc(q.enunciado)}</h2>
          <div id="area"></div>
          <div id="feedback" aria-live="polite"></div>
        </article>
      </div></section>`;
    TIPOS[q.tipo].renderizar(q, run);
    window.scrollTo({ top: 0 });
  }

  function finalizar(acertou, pts) {
    const q = atual();
    run.fim = true;
    run.pts += pts;
    if (pts > 0) run.acertos++;
    if (acertou && run.erros === 0) run.perfeitas++;
    // resposta errada sempre conta como pelo menos 1 erro (desafios de uma tentativa só não incrementam run.erros)
    aoResponder({ q: q.id, ok: acertou, erros: acertou ? run.erros : Math.max(run.erros, 1), pts });
    const ultimo = run.i === run.nivel.desafios.length - 1;
    const titulo = !acertou ? 'Não foi dessa vez' : run.erros === 0 ? 'Perfeito!' : run.erros === 1 ? 'Certo, com um tropeço' : 'Concluído';
    if (!run.nivel.limiteSeg) $('.pts').textContent = run.pts + ' pts';
    $('#feedback').innerHTML = `<div class="fb ${acertou ? 'bom' : 'ruim'}">
      <b>${titulo}</b> <span>+${pts} pts</span>
      ${run.tropecos.length ? `<div class="tropecos"><p><b>${acertou ? 'Onde você tropeçou' : 'Por que não'}</b></p>
        <ul>${run.tropecos.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${run.tropecos.length > 6 ? `<p class="motivo">e mais ${run.tropecos.length - 6}.</p>` : ''}</div>` : ''}
      <p>${run.tropecos.length ? '<b>Explicação:</b> ' : ''}${esc(q.explicacao)}</p>
      <div class="acoes"><button class="btn" data-acao="proximo">${ultimo ? 'Ver resultado' : 'Continuar'}</button></div>
    </div>`;
    $('[data-acao="proximo"]').focus({ preventScroll: true });
    $('#feedback').scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'nearest' });
  }

  return {
    iniciar,
    ativa: () => run !== null,
    resultadoAtual: () => run,
    encerrar() { pararRelogio(); run = null; },
    clique(alvo) {
      if (!run || run.fim) return;
      const q = atual();
      TIPOS[q.tipo].clique(alvo, q, run, api);
    },
    enviarNumero() {
      if (!run || run.fim) return;
      const q = atual();
      if (q.tipo === 'numero') TIPOS.numero.enviar(q, run, api);
    },
    proximo() {
      if (!run) return;
      if (run.esgotado) return;
      run.i++;
      if (run.i < run.nivel.desafios.length) telaDesafio(); else { pararRelogio(); aoTerminar(run); }
    }
  };
}
