// Lobby: jogadores deste aparelho (sem senha) e a sessão que troca o progresso de lugar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarJogadores, jogadoresIniciais, criarJogador, entrarComo, removerJogador, sincronizarNome, validarApelido, chaveDoJogador, MAX_JOGADORES, ID_PRINCIPAL, CHAVE_JOGADORES } from '../../js/conta/jogadores.js';
import { criarSessaoDeJogo } from '../../js/conta/sessao.js';
import { normalizar } from '../../js/core/storage.js';

const ref = { limites: { 1: 300 }, perguntas: new Set(['p1']), conquistas: new Set(), missoes: new Set(), empresa: new Set(), datacenter: new Set() };
const memoria = (inicial = {}) => {
  const mapa = new Map(Object.entries(inicial));
  return { mapa, getItem: k => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, String(v)), removeItem: k => mapa.delete(k) };
};
const seq = () => { let i = 0; return () => ((i++ * 7) % 36) / 36; };

test('primeira vez: o progresso que já existia vira o jogador principal, na mesma chave', () => {
  const j = jogadoresIniciais({ perfil: { nome: 'Leo', criadoEm: '2026-01-01T00:00:00.000Z' } }, '2026-11-30T00:00:00.000Z');
  assert.equal(j.ativo, ID_PRINCIPAL);
  assert.equal(j.lista[0].nome, 'Leo');
  assert.equal(chaveDoJogador(ID_PRINCIPAL), 'network-command');
  assert.equal(jogadoresIniciais(null).lista[0].nome, 'Jogador 1');
});

test('apelido: obrigatório, sem caracteres estranhos e sem repetir (maiúsculas não contam)', () => {
  const lista = [{ id: ID_PRINCIPAL, nome: 'Leo' }];
  assert.ok(validarApelido('', lista).erro);
  assert.ok(validarApelido('<b>x</b>', lista).erro);
  assert.ok(validarApelido('LEO', lista).erro);
  assert.equal(validarApelido('  Ana   Paula ', lista).nome, 'Ana Paula');
  assert.equal(validarApelido('Leo', lista, ID_PRINCIPAL).nome, 'Leo', 'o próprio jogador pode manter o nome');
});

test('criar, entrar, remover: regras da lista', () => {
  let j = jogadoresIniciais(null);
  const r = criarJogador(j, { nome: 'Ana', avatar: 'nuvem' }, { aleatorio: seq() });
  assert.equal(r.erro, undefined);
  j = r.jogadores;
  assert.equal(j.ativo, r.jogador.id, 'quem cria já entra');
  assert.match(r.jogador.id, /^j[0-9a-z]{8}$/);
  assert.ok(criarJogador(j, { nome: 'Bia', avatar: 'inexistente' }).erro);
  j = entrarComo(j, ID_PRINCIPAL).jogadores;
  assert.equal(j.ativo, ID_PRINCIPAL);
  assert.ok(entrarComo(j, 'jnaoexiste').erro);
  j = removerJogador(j, ID_PRINCIPAL).jogadores;
  assert.equal(j.ativo, r.jogador.id, 'removendo o ativo, entra o próximo');
  assert.ok(removerJogador(j, r.jogador.id).erro, 'sempre sobra um jogador');
  let cheio = jogadoresIniciais(null);
  for (let i = 1; i < MAX_JOGADORES; i++) cheio = criarJogador(cheio, { nome: `J${i}`, avatar: 'cabo' }).jogadores;
  assert.equal(cheio.lista.length, MAX_JOGADORES);
  assert.ok(criarJogador(cheio, { nome: 'Mais um', avatar: 'cabo' }).erro);
});

test('lista lida do disco é validada (ids, apelidos, repetidos, limite, ativo)', () => {
  const j = normalizarJogadores({ ativo: 'jinventado', lista: [
    { id: 'principal', nome: 'Leo', avatar: 'roteador', criadoEm: 'x' },
    { id: '../../etc', nome: 'Mal', avatar: 'roteador' },
    { id: 'jabcd1234', nome: 'leo', avatar: 'nuvem' },
    { id: 'jabcd5678', nome: '<img src=x>', avatar: 'nuvem' },
    { id: 'jabcd9999', nome: 'Ana', avatar: 'hack' },
    ...Array.from({ length: 20 }, (_, i) => ({ id: `jzz${String(i).padStart(4, '0')}`, nome: `N${i}`, avatar: 'cabo' }))
  ] });
  assert.equal(j.lista[0].id, 'principal');
  assert.equal(j.lista[1].nome, 'Ana');
  assert.equal(j.lista[1].avatar, 'roteador', 'avatar desconhecido vira o padrão');
  assert.equal(j.lista.length, MAX_JOGADORES);
  assert.equal(j.ativo, 'principal', 'ativo inexistente cai no primeiro');
  assert.deepEqual(normalizarJogadores('lixo'), { versao: 1, ativo: null, lista: [] });
});

test('o nome trocado no Perfil acompanha o lobby (sem repetir apelido)', () => {
  let j = criarJogador(jogadoresIniciais(null), { nome: 'Ana', avatar: 'nuvem' }).jogadores;
  j = sincronizarNome(j, j.ativo, 'Ana Clara');
  assert.ok(j.lista.some(x => x.nome === 'Ana Clara'));
  assert.equal(sincronizarNome(j, j.ativo, 'Jogador 1'), j, 'nome de outro jogador não é copiado');
});

test('sessão: cada jogador salva na sua chave; convidado não salva; remover apaga o progresso', () => {
  const mem = memoria({ 'network-command': JSON.stringify({ versao: 4, perfil: { nome: 'Leo', criadoEm: '2026-01-01T00:00:00.000Z' }, quiz: { melhor: { 1: { pts: 200, estrelas: 2 } }, historico: [] } }) });
  let estado = null;
  const s = criarSessaoDeJogo({ referencia: ref, armazenamento: mem, aoTrocar: e => { estado = normalizar(e, ref); } });
  assert.equal(s.atual().nome, 'Leo');
  assert.equal(s.carregarAtual().quiz.melhor[1].pts, 200);
  assert.ok(mem.mapa.has(CHAVE_JOGADORES));

  assert.equal(s.criar({ nome: 'Ana', avatar: 'nuvem' }).erro, undefined);
  assert.equal(estado.perfil.nome, 'Ana');
  assert.deepEqual(estado.quiz.melhor, {}, 'jogador novo começa do zero');
  const idAna = s.atual().id;
  s.provedor().salvar({ ...estado, quiz: { melhor: { 1: { pts: 100, estrelas: 1 } }, historico: [] } });
  assert.ok(mem.mapa.has(`network-command@${idAna}`));
  assert.equal(JSON.parse(mem.mapa.get('network-command')).quiz.melhor[1].pts, 200, 'o progresso do Leo não foi tocado');

  s.entrar(ID_PRINCIPAL);
  assert.equal(estado.quiz.melhor[1].pts, 200);
  assert.equal(s.resumo(idAna).xp, 100);

  s.jogarComoConvidado();
  assert.ok(s.ehConvidado());
  const antes = [...mem.mapa.entries()].map(([k, v]) => k + v).join();
  s.provedor().salvar({ ...estado, perfil: { nome: 'X', criadoEm: '2026-01-01T00:00:00.000Z' } });
  assert.equal([...mem.mapa.entries()].map(([k, v]) => k + v).join(), antes, 'convidado não grava nada');

  s.entrar(idAna);
  assert.equal(s.ehConvidado(), false);
  assert.equal(s.remover(idAna).erro, undefined);
  assert.equal(mem.mapa.has(`network-command@${idAna}`), false, 'o progresso do removido é apagado');
  assert.equal(s.atual().id, ID_PRINCIPAL);
  assert.equal(estado.perfil.nome, 'Leo');
  // a lista sobrevive a recarregar
  const s2 = criarSessaoDeJogo({ referencia: ref, armazenamento: mem });
  assert.deepEqual(s2.lista().map(j => j.nome), ['Leo']);
});
