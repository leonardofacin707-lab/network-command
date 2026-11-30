import { validarMissao } from './verificar.js';

export async function carregarMissoes(base = new URL('../../data/', import.meta.url)) {
  const ler = async nome => {
    const r = await fetch(new URL(nome, base));
    if (!r.ok) throw new Error(`Falha ao carregar ${nome} (HTTP ${r.status})`);
    return r.json();
  };
  const [missoes, licoes] = await Promise.all([ler('missions.json'), ler('licoes.json')]);
  return montarMissoes(missoes, licoes);
}

const texto = (v, max) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null);
/** Lição mostrada ao concluir a missão: o que estava acontecendo, por que a correção funciona e como diagnosticar. */
export function validarLicao(l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const problema = texto(l.problema, 400), solucao = texto(l.solucao, 400), comando = texto(l.comando, 300);
  if (!problema || !solucao || !comando) return null;
  const licao = { problema, solucao, comando, modulo: Number.isInteger(l.modulo) && l.modulo >= 1 && l.modulo <= 17 ? l.modulo : null };
  const alem = texto(l.alem, 300);
  if (alem) licao.alem = alem;
  return licao;
}

/** Descarta missões inválidas ou com id repetido (nunca derruba o app por um dado ruim). A lição é opcional. */
export function montarMissoes(bruto, licoes = {}) {
  const vistos = new Set();
  const lista = [];
  for (const m of Array.isArray(bruto) ? bruto : []) {
    const ok = validarMissao(m);
    if (ok && !vistos.has(ok.id)) {
      vistos.add(ok.id);
      const licao = validarLicao(licoes?.[ok.id]);
      lista.push(licao ? { ...ok, licao } : ok);
    }
  }
  return lista;
}
