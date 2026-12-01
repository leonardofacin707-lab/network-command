// Tela inicial com o lobby: quem vai jogar (jogadores deste aparelho, sem senha) e o botão "Jogar" com os modos de jogo.
import { esc } from '../core/ui.js';
import { diaLocal } from '../quiz/diario.js';
import { svgAvatar, ROTULO_AVATAR } from '../app/avatares.js';
import { AVATARES, MAX_JOGADORES } from '../conta/jogadores.js';
import { xpDoEstado, nivelDoJogador } from '../core/progression.js';

/** Modos de jogo (todos levam a páginas que existem). */
function modos(estado, ctx) {
  const feitas = id => ctx.missoes.filter(m => m.modulo === id && estado.missoes[m.id]?.concluida).length;
  const total = id => ctx.missoes.filter(m => m.modulo === id).length;
  const lista = [
    { href: '#/tutorial', nome: 'Tutorial', desc: 'Monte sua primeira rede passo a passo: cabos, endereços IP e ping.', meta: estado.tutorial?.concluido ? 'Concluído ✓' : 'Comece por aqui', destaque: !estado.tutorial?.concluido },
    { href: '#/conhecimento', nome: 'Quiz por níveis', desc: 'Perguntas dos módulos do curso, com explicação em cada resposta.', meta: `${Object.keys(estado.quiz.melhor).length} de ${ctx.catalogo.niveis.length} níveis jogados` },
    { href: '#/conhecimento/treino', nome: 'Treino e desafio do dia', desc: 'Treino misto ou por módulo e 3 desafios novos por dia.', meta: estado.diario?.ultimoDia === diaLocal() ? 'Desafio de hoje feito ✓' : 'Desafio de hoje disponível' },
    { href: '#/conhecimento/simulado', nome: 'Simulado', desc: 'Prova cronometrada para treinar para o exame do curso (não é o exame oficial).', meta: `${Object.keys(estado.simulados ?? {}).length} simulados feitos` },
    { href: '#/missoes', nome: 'Missões', desc: 'Redes com defeito para diagnosticar e consertar no simulador.', meta: `${feitas('missoes')} de ${total('missoes')} concluídas` },
    { href: '#/campus', nome: 'Campus de Redes', desc: 'VLANs, trunks e roteamento entre VLANs em uma rede de campus.', meta: `${feitas('campus')} de ${total('campus')} concluídas` },
    { href: '#/laboratorio', nome: 'Laboratório livre', desc: 'Monte qualquer rede e teste no terminal simulado.', meta: 'Sem objetivo: experimente' },
    { href: '#/empresa', nome: 'Empresa', desc: 'Planeje a rede de uma empresa: sub-redes e equipamentos.', meta: `${ctx.empresa.projetos.length} projetos` },
    { href: '#/datacenter', nome: 'Data Center', desc: 'Dimensione as camadas de um data center para cada desafio.', meta: `${ctx.datacenter.desafios.length} desafios` }
  ];
  return lista;
}

export default {
  id: 'inicio',
  montar(raiz, ctx) {
    const { store, sessao } = ctx;
    let aberto = false, criando = false, gerenciando = false, confirmar = null, mensagem = '', erroForm = '';
    const controle = new AbortController();
    const on = (tipo, fn) => raiz.addEventListener(tipo, fn, { signal: controle.signal });

    function cartao(j, ativo) {
      const r = ativo ? (xp => ({ xp, nivel: nivelDoJogador(xp).nivel }))(xpDoEstado(store.obter())) : sessao.resumo(j.id);
      return `<li><button class="jogador${ativo ? ' ativo' : ''}" type="button" data-jogador="${esc(j.id)}" aria-pressed="${ativo}">
        ${svgAvatar(j.avatar)}<span class="jog-txt"><b>${esc(j.nome)}</b><small>Nível ${r.nivel} · ${r.xp} XP</small></span>
        ${ativo ? '<span class="jog-ok">jogando</span>' : ''}</button></li>`;
    }

    function formNovo() {
      return `<form id="form-jogador" class="form-jogador" novalidate>
        <label for="apelido">Apelido do novo jogador</label>
        <input id="apelido" class="campo" name="apelido" maxlength="40" autocomplete="off" aria-describedby="erro-jogador">
        <fieldset class="avatares"><legend>Avatar</legend>
          ${AVATARES.map((a, i) => `<label class="avatar-op"><input type="radio" name="avatar" value="${a}" ${i === 0 ? 'checked' : ''}>${svgAvatar(a)}<span>${ROTULO_AVATAR[a]}</span></label>`).join('')}
        </fieldset>
        <p id="erro-jogador" class="ruim-txt" role="alert">${esc(erroForm)}</p>
        <div class="acoes"><button class="btn" type="submit">Criar e entrar</button> <button class="btn-sec" type="button" data-acao="cancelar-novo">Cancelar</button></div>
      </form>`;
    }

    function gerenciar() {
      const lista = sessao.lista();
      return `<div class="gerenciar" id="gerenciar">
        <h3>Gerenciar jogadores</h3>
        <ul class="lista-gerenciar">${lista.map(j => `<li>${svgAvatar(j.avatar)} <b>${esc(j.nome)}</b>
          ${confirmar === j.id
            ? `<span class="ruim-txt">Apagar ${esc(j.nome)} e todo o progresso dele deste aparelho?</span> <button class="btn btn-perigo" type="button" data-remover-sim="${esc(j.id)}">Apagar</button> <button class="btn-sec" type="button" data-acao="remover-nao">Cancelar</button>`
            : `<button class="btn-sec" type="button" data-remover="${esc(j.id)}" ${lista.length === 1 ? 'disabled aria-describedby="um-jogador"' : ''}>Remover</button>`}</li>`).join('')}</ul>
        ${lista.length === 1 ? '<p class="motivo" id="um-jogador">É preciso ter pelo menos um jogador. Para começar do zero, use Perfil → Apagar progresso.</p>' : ''}
        <p class="motivo">Para trocar o apelido do jogador atual, use o <a href="#/perfil">Perfil</a>.</p>
      </div>`;
    }

    const desenhar = () => {
      const estado = store.obter();
      const atual = sessao.atual();
      const convidado = sessao.ehConvidado();
      const lista = sessao.lista();
      raiz.innerHTML = `<section class="band inicio"><div class="wrap">
        <div class="painel inicio-capa">
          <h2 class="inicio-marca">NETWORK <span>COMMAND</span></h2>
          <p class="sub">Jogo de estudo de redes: quiz, simulador e missões de diagnóstico.</p>
          <div class="lobby" role="group" aria-labelledby="lobby-titulo">
            <h3 id="lobby-titulo">Quem vai jogar?</h3>
            ${convidado ? '<p class="aviso-convidado">Você está jogando como <b>convidado</b>: nada do que fizer agora será salvo. Escolha um jogador para salvar o progresso.</p>' : ''}
            <ul class="jogadores">${lista.map(j => cartao(j, !convidado && j.id === atual.id)).join('')}
              ${lista.length < MAX_JOGADORES && !criando ? '<li><button class="jogador novo" type="button" data-acao="novo">+ Novo jogador</button></li>' : ''}</ul>
            ${criando ? formNovo() : ''}
            <p id="lobby-msg" class="ok-txt" role="status">${esc(mensagem)}</p>
          </div>
          <button class="btn btn-jogar" id="jogar" type="button" aria-expanded="${aberto}" aria-controls="modos" aria-describedby="jogar-como">Jogar</button>
          <p class="jogar-como" id="jogar-como">como ${convidado ? 'convidado (sem salvar)' : `<b>${esc(atual.nome)}</b>`}</p>
          <div class="acoes lobby-extras">
            ${convidado ? '' : '<button class="btn-sec" type="button" data-acao="convidado">Entrar como convidado (sem salvar)</button>'}
            <button class="btn-sec" type="button" data-acao="gerenciar" aria-expanded="${gerenciando}">Gerenciar jogadores</button>
          </div>
          ${gerenciando ? gerenciar() : ''}
          <p class="inicio-conta">Os jogadores ficam só neste aparelho e <b>não têm senha</b>: o lobby organiza quem joga, não protege um jogador do outro.
            Para levar um jogador a outro aparelho, use <a href="#/sincronizar">Sincronizar progresso</a>. Login com conta: não disponível nesta versão.</p>
        </div>
        <div id="modos" class="inicio-modos" ${aberto ? '' : 'hidden'}>
          <h2>Escolha como jogar</h2>
          <ul class="modos">${modos(estado, ctx).map(m => `<li><a class="modo${m.destaque ? ' destaque' : ''}" href="${m.href}">
            <b>${esc(m.nome)}</b><span>${esc(m.desc)}</span><small>${esc(m.meta)}</small></a></li>`).join('')}</ul>
          <p class="sub"><a href="#/dashboard">Ver o painel com todo o seu progresso</a></p>
        </div>
      </div></section>`;
    };
    const focar = sel => raiz.querySelector(sel)?.focus();

    on('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'jogar') {
        aberto = !aberto;
        b.setAttribute('aria-expanded', String(aberto));
        raiz.querySelector('#modos').hidden = !aberto;
        if (aberto) focar('#modos .modo');
        return;
      }
      if (b.dataset.jogador) {
        const j = sessao.lista().find(x => x.id === b.dataset.jogador);
        mensagem = sessao.entrar(b.dataset.jogador).erro ?? `Jogando como ${j.nome}.`;
        desenhar(); focar(`[data-jogador="${b.dataset.jogador}"]`);
        return;
      }
      const acao = b.dataset.acao;
      if (acao === 'novo') { criando = true; erroForm = ''; mensagem = ''; desenhar(); focar('#apelido'); }
      else if (acao === 'cancelar-novo') { criando = false; erroForm = ''; desenhar(); focar('[data-acao="novo"]'); }
      else if (acao === 'convidado') { sessao.jogarComoConvidado(); mensagem = 'Jogando como convidado: nada será salvo.'; desenhar(); focar('#jogar'); }
      else if (acao === 'gerenciar') { gerenciando = !gerenciando; confirmar = null; desenhar(); focar('[data-acao="gerenciar"]'); }
      else if (acao === 'remover-nao') { confirmar = null; desenhar(); focar('#gerenciar [data-remover]'); }
      else if (b.dataset.remover) { confirmar = b.dataset.remover; desenhar(); focar('[data-remover-sim]'); }
      else if (b.dataset.removerSim) {
        const nome = sessao.lista().find(x => x.id === b.dataset.removerSim)?.nome;
        const r = sessao.remover(b.dataset.removerSim);
        confirmar = null; mensagem = r.erro ?? `${nome} foi removido deste aparelho.`;
        desenhar(); focar('#lobby-msg');
      }
    });
    on('submit', e => {
      if (e.target.id !== 'form-jogador') return;
      e.preventDefault();
      const f = new FormData(e.target);
      const r = sessao.criar({ nome: f.get('apelido'), avatar: f.get('avatar') });
      if (r.erro) {
        erroForm = r.erro;
        raiz.querySelector('#erro-jogador').textContent = r.erro;
        focar('#apelido');
        return;
      }
      criando = false; erroForm = ''; mensagem = `Jogador criado. Jogando como ${sessao.atual().nome}.`;
      desenhar(); focar('#jogar');
    });

    desenhar();
    const pararStore = store.ouvir(() => { if (!criando) desenhar(); });
    return () => { controle.abort(); pararStore(); };
  }
};
