// Sessão de jogo: quem está jogando agora (um jogador do lobby ou um convidado) e onde o progresso é salvo.
// Usa o armazenamento do navegador; as regras puras ficam em jogadores.js.
import { normalizar, lerBruto, apagar, estadoInicial } from '../core/storage.js';
import { xpDoEstado, nivelDoJogador } from '../core/progression.js';
import { provedorLocal, provedorConvidado } from './provedores.js';
import { CHAVE_JOGADORES, chaveDoJogador, normalizarJogadores, jogadoresIniciais, criarJogador, entrarComo, removerJogador, sincronizarNome, ID_PRINCIPAL } from './jogadores.js';

/**
 * aoTrocar(estado): chamado quando o jogador muda; quem chama coloca o estado no store.
 * Devolve a API usada pelo lobby, pelo cabeçalho e pelo main.js.
 */
export function criarSessaoDeJogo({ referencia, armazenamento = globalThis.localStorage, aoTrocar = () => {} }) {
  const lerIndice = () => { try { return JSON.parse(armazenamento.getItem(CHAVE_JOGADORES)); } catch { return null; } };
  const gravarIndice = () => { try { armazenamento.setItem(CHAVE_JOGADORES, JSON.stringify(jogadores)); } catch { /* sem armazenamento: o lobby funciona só nesta aba */ } };

  let jogadores = normalizarJogadores(lerIndice());
  if (!jogadores.lista.length) { jogadores = jogadoresIniciais(lerBruto(armazenamento, chaveDoJogador(ID_PRINCIPAL))); gravarIndice(); }
  let convidado = false;
  const ouvintes = new Set();
  const avisar = () => ouvintes.forEach(f => f());

  const provedor = () => (convidado ? provedorConvidado : provedorLocal(chaveDoJogador(jogadores.ativo), armazenamento));
  const trocar = estado => { aoTrocar(estado); avisar(); };

  return {
    provedor,
    ehConvidado: () => convidado,
    lista: () => jogadores.lista,
    /** Jogador em uso (o convidado não está na lista). */
    atual: () => (convidado ? { id: null, nome: 'Convidado', avatar: 'nuvem' } : jogadores.lista.find(j => j.id === jogadores.ativo)),
    carregarAtual: () => provedor().carregar(referencia),
    ouvir(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },

    /** Nível e XP de um jogador, lidos do que está salvo (para o lobby). */
    resumo(id) {
      const e = normalizar(lerBruto(armazenamento, chaveDoJogador(id)), referencia);
      const xp = xpDoEstado(e);
      return { xp, nivel: nivelDoJogador(xp).nivel };
    },

    entrar(id) {
      if (!convidado && id === jogadores.ativo) return {};
      const r = entrarComo(jogadores, id);
      if (r.erro) return r;
      jogadores = r.jogadores; convidado = false; gravarIndice();
      trocar(provedor().carregar(referencia));
      return {};
    },

    criar(dados) {
      const r = criarJogador(jogadores, dados);
      if (r.erro) return r;
      jogadores = r.jogadores; convidado = false; gravarIndice();
      const inicial = estadoInicial();
      trocar({ ...inicial, perfil: { ...inicial.perfil, nome: r.jogador.nome } });
      return {};
    },

    jogarComoConvidado() {
      if (convidado) return {};
      convidado = true;
      trocar(estadoInicial());
      return {};
    },

    /** Remove o jogador e apaga o progresso dele deste aparelho. */
    remover(id) {
      const eraAtivo = !convidado && id === jogadores.ativo;
      const r = removerJogador(jogadores, id);
      if (r.erro) return r;
      apagar(armazenamento, chaveDoJogador(id));
      jogadores = r.jogadores; gravarIndice();
      if (eraAtivo) trocar(provedor().carregar(referencia)); else avisar();
      return {};
    },

    /** Chamado a cada mudança de estado: o apelido da lista acompanha o nome trocado no Perfil. */
    observar(estado) {
      if (convidado || !estado.perfil?.nome) return;
      const novo = sincronizarNome(jogadores, jogadores.ativo, estado.perfil.nome);
      if (novo !== jogadores) { jogadores = novo; gravarIndice(); avisar(); }
    }
  };
}
