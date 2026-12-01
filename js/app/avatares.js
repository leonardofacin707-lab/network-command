// Avatares dos jogadores: ícones de rede desenhados aqui mesmo (sem imagens de fora).
const DESENHOS = {
  roteador: '<circle cx="12" cy="12" r="8"/><path d="M12 6v12M6 12h12M9.5 8.5 12 6l2.5 2.5M9.5 15.5 12 18l2.5-2.5"/>',
  switch: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h.01M10 12h.01M13 12h.01M16 12h.01"/>',
  servidor: '<rect x="5" y="3" width="14" height="7" rx="1.5"/><rect x="5" y="14" width="14" height="7" rx="1.5"/><path d="M8 6.5h.01M8 17.5h.01"/>',
  antena: '<path d="M12 21V11M8.5 7.5a5 5 0 0 1 7 0M5.5 4.5a9.5 9.5 0 0 1 13 0"/><circle cx="12" cy="11" r="1.5"/>',
  nuvem: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z"/>',
  escudo: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  satelite: '<path d="m13 7 4 4M5 15l4 4M9 11l4 4M14 6l2-2 4 4-2 2M4 16l2-2 4 4-2 2"/><path d="M8 10l6 6"/>',
  cabo: '<path d="M4 20c4 0 4-8 8-8s4-8 8-8"/><rect x="2" y="17" width="5" height="5" rx="1"/><rect x="17" y="2" width="5" height="5" rx="1"/>'
};
export const ROTULO_AVATAR = { roteador: 'Roteador', switch: 'Switch', servidor: 'Servidor', antena: 'Antena', nuvem: 'Nuvem', escudo: 'Escudo', satelite: 'Satélite', cabo: 'Cabo' };

/** SVG decorativo (o nome do jogador sempre aparece em texto ao lado). */
export const svgAvatar = (id, classe = 'avatar') =>
  `<svg class="${classe} av-${DESENHOS[id] ? id : 'roteador'}" viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[id] ?? DESENHOS.roteador}</svg>`;
