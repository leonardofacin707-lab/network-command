// Jogador atual no cabeçalho (ao lado da engrenagem): leva ao lobby para trocar de jogador.
import { esc } from '../core/ui.js';
import { svgAvatar } from './avatares.js';

export function montarChipJogador(sessao) {
  const chip = document.getElementById('jogador-chip');
  if (!chip) return;
  const desenhar = () => {
    const j = sessao.atual();
    const convidado = sessao.ehConvidado();
    chip.classList.toggle('convidado', convidado);
    chip.setAttribute('aria-label', `${convidado ? 'Jogando como convidado, sem salvar' : `Jogador: ${j.nome}`}. Trocar jogador`);
    chip.title = 'Trocar jogador';
    chip.innerHTML = `${svgAvatar(j.avatar)}<span class="nome">${esc(j.nome)}</span>${convidado ? '<span class="selo proto">não salva</span>' : ''}`;
  };
  desenhar();
  sessao.ouvir(desenhar);
}
