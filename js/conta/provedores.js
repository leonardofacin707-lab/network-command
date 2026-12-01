// Onde o progresso fica guardado. Existem dois provedores, os dois só neste aparelho e sem login:
//   local      cada jogador do lobby tem a sua chave no armazenamento do navegador
//   convidado  joga sem salvar nada (o progresso some ao trocar de jogador ou fechar)
// Login com conta NÃO existe no jogo: este arquivo define o formato que um provedor futuro terá de seguir
// (ver docs/ARQUITETURA.md, seção "Conta e login"). Nenhum provedor guarda senha.
import { carregar, salvar, apagar, estadoInicial, CHAVE } from '../core/storage.js';

/**
 * Formato de um provedor:
 *   id            texto curto e único
 *   nome          nome mostrado ao jogador
 *   descricao     uma frase sobre onde o progresso fica
 *   disponivel    true só quando o provedor funciona de verdade nesta versão
 *   precisaLogin  se exige entrar com uma conta
 *   carregar(ref) -> estado        lê e valida (sempre por normalizar)
 *   salvar(estado) -> boolean      grava; false se não foi possível
 *   apagar() -> boolean            remove o progresso guardado por ele
 */
export const CAMPOS_PROVEDOR = ['id', 'nome', 'descricao', 'disponivel', 'precisaLogin', 'carregar', 'salvar', 'apagar'];

/** Provedor local de um jogador (chave = onde o progresso dele fica). */
export const provedorLocal = (chave = CHAVE, armazenamento = globalThis.localStorage) => Object.freeze({
  id: 'local',
  nome: 'Neste aparelho',
  descricao: 'O progresso fica salvo só neste navegador. Para levar a outro aparelho, use a sincronização por código.',
  disponivel: true,
  precisaLogin: false,
  carregar: ref => carregar(ref, armazenamento, chave),
  salvar: estado => salvar(estado, armazenamento, chave),
  apagar: () => apagar(armazenamento, chave)
});

export const provedorConvidado = Object.freeze({
  id: 'convidado',
  nome: 'Convidado',
  descricao: 'Joga sem salvar: o progresso some ao trocar de jogador ou fechar o jogo.',
  disponivel: true,
  precisaLogin: false,
  carregar: () => estadoInicial(),
  salvar: () => true,
  apagar: () => true
});

/** Provedores que existem nesta versão (só os que funcionam entram aqui: nada de opção que não faz nada). */
export const PROVEDORES = [provedorLocal(), provedorConvidado];

/** Confere se um objeto segue o formato de provedor (usado nos testes e por quem for adicionar um novo). */
export function provedorValido(p) {
  if (!p || typeof p !== 'object') return false;
  if (typeof p.id !== 'string' || !/^[a-z][a-z0-9-]{0,19}$/.test(p.id)) return false;
  if (typeof p.nome !== 'string' || typeof p.descricao !== 'string') return false;
  if (typeof p.disponivel !== 'boolean' || typeof p.precisaLogin !== 'boolean') return false;
  return ['carregar', 'salvar', 'apagar'].every(f => typeof p[f] === 'function');
}
