// Jogadores deste aparelho (sem DOM): a lista que o lobby mostra. Cada jogador tem o próprio progresso salvo.
// NÃO há senha nem conta: o lobby organiza quem joga no mesmo aparelho, não protege um jogador do outro.
import { CHAVE, MAX_NOME, NOME_VALIDO } from '../core/storage.js';

export const CHAVE_JOGADORES = 'network-command-jogadores';
export const ID_PRINCIPAL = 'principal'; // usa a chave antiga (network-command): quem já jogava não perde nada
export const MAX_JOGADORES = 8;
export const AVATARES = ['roteador', 'switch', 'servidor', 'antena', 'nuvem', 'escudo', 'satelite', 'cabo'];
const ID_VALIDO = /^(principal|j[0-9a-z]{4,12})$/;
const dataValida = s => typeof s === 'string' && !Number.isNaN(Date.parse(s));

/** Onde fica o progresso de cada jogador. */
export const chaveDoJogador = id => (id === ID_PRINCIPAL ? CHAVE : `${CHAVE}@${id}`);

/** Valida o apelido (mesmas regras do nome de exibição) e não deixa repetir no aparelho. */
export function validarApelido(texto, lista = [], ignorarId = null) {
  const nome = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (!nome) return { erro: 'Digite um apelido.' };
  if (nome.length > MAX_NOME) return { erro: `Use no máximo ${MAX_NOME} caracteres.` };
  if (!NOME_VALIDO.test(nome)) return { erro: 'Use só letras, números, espaço, ponto, hífen, apóstrofo ou sublinhado.' };
  if (lista.some(j => j.id !== ignorarId && j.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) return { erro: 'Já existe um jogador com esse apelido neste aparelho.' };
  return { nome };
}

/** Lista vinda do armazenamento: só jogadores válidos, sem repetir, no máximo 8; ativo sempre existe na lista. */
export function normalizarJogadores(bruto) {
  const lista = [];
  const vistos = new Set();
  for (const j of Array.isArray(bruto?.lista) ? bruto.lista : []) {
    if (!j || typeof j !== 'object' || !ID_VALIDO.test(j.id) || vistos.has(j.id)) continue;
    const v = validarApelido(j.nome, lista);
    if (v.erro) continue;
    vistos.add(j.id);
    lista.push({ id: j.id, nome: v.nome, avatar: AVATARES.includes(j.avatar) ? j.avatar : AVATARES[0],
      criadoEm: dataValida(j.criadoEm) ? j.criadoEm : new Date(0).toISOString(), ultimoAcesso: dataValida(j.ultimoAcesso) ? j.ultimoAcesso : null });
    if (lista.length === MAX_JOGADORES) break;
  }
  const ativo = lista.some(j => j.id === bruto?.ativo) ? bruto.ativo : lista[0]?.id ?? null;
  return { versao: 1, ativo, lista };
}

/** Primeira vez com o lobby: o progresso que já existia vira o jogador principal (nada é movido nem apagado). */
export function jogadoresIniciais(estadoPrincipal, agora = new Date().toISOString()) {
  const nome = validarApelido(estadoPrincipal?.perfil?.nome).nome ?? 'Jogador 1';
  return { versao: 1, ativo: ID_PRINCIPAL, lista: [{ id: ID_PRINCIPAL, nome, avatar: AVATARES[0], criadoEm: estadoPrincipal?.perfil?.criadoEm ?? agora, ultimoAcesso: agora }] };
}

/** Identificador novo, curto e sem relação com o apelido (não identifica a pessoa). */
export function novoId(existentes, aleatorio = Math.random) {
  for (;;) {
    const id = 'j' + Array.from({ length: 8 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(aleatorio() * 36)]).join('');
    if (!existentes.some(j => j.id === id)) return id;
  }
}

export function criarJogador(jogadores, { nome, avatar }, { agora = new Date().toISOString(), aleatorio } = {}) {
  if (jogadores.lista.length >= MAX_JOGADORES) return { erro: `Este aparelho já tem ${MAX_JOGADORES} jogadores. Remova um para criar outro.` };
  const v = validarApelido(nome, jogadores.lista);
  if (v.erro) return v;
  if (!AVATARES.includes(avatar)) return { erro: 'Escolha um avatar.' };
  const jogador = { id: novoId(jogadores.lista, aleatorio), nome: v.nome, avatar, criadoEm: agora, ultimoAcesso: agora };
  return { jogadores: { ...jogadores, ativo: jogador.id, lista: [...jogadores.lista, jogador] }, jogador };
}

export function entrarComo(jogadores, id, agora = new Date().toISOString()) {
  if (!jogadores.lista.some(j => j.id === id)) return { erro: 'Jogador não encontrado.' };
  return { jogadores: { ...jogadores, ativo: id, lista: jogadores.lista.map(j => (j.id === id ? { ...j, ultimoAcesso: agora } : j)) } };
}

/** Remove da lista (o progresso é apagado por quem chama). Sempre sobra pelo menos um jogador. */
export function removerJogador(jogadores, id) {
  if (!jogadores.lista.some(j => j.id === id)) return { erro: 'Jogador não encontrado.' };
  if (jogadores.lista.length === 1) return { erro: 'É preciso ter pelo menos um jogador. Para começar do zero, use Perfil → Apagar progresso.' };
  const lista = jogadores.lista.filter(j => j.id !== id);
  return { jogadores: { ...jogadores, lista, ativo: jogadores.ativo === id ? lista[0].id : jogadores.ativo } };
}

/** Mantém o apelido da lista igual ao nome de exibição do Perfil (quando ele é trocado lá). */
export function sincronizarNome(jogadores, id, nome) {
  const v = validarApelido(nome, jogadores.lista, id);
  const atual = jogadores.lista.find(j => j.id === id);
  if (v.erro || !atual || atual.nome === v.nome) return jogadores;
  return { ...jogadores, lista: jogadores.lista.map(j => (j.id === id ? { ...j, nome: v.nome } : j)) };
}
