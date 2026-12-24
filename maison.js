// Commun à tous les jeux : quitter et recommencer, en haut à gauche, à tout moment.
// Chaque jeu écoute « restart » pour lancer une partie neuve, et « keep » pour garder le score de la partie en cours.
{
  const icon = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  document.body.insertAdjacentHTML('beforeend', `<style>
    #nav{position:fixed;z-index:3;top:calc(11px + env(safe-area-inset-top));left:calc(9px + env(safe-area-inset-left));display:flex;gap:8px}
    #nav button{width:44px;height:44px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:#fffd;color:#2b1f4d;cursor:pointer;touch-action:manipulation}
    #nav button:active{scale:.9}#nav button:focus-visible{outline:4px solid #2b1f4d;outline-offset:2px}
    @media (max-width:360px){#hud,#hud #score{font-size:26px}} /* petits écrans : le score côtoie les boutons */
  </style><div id="nav"><button id="quit" aria-label="Quitter">${icon('M6 6l12 12M18 6L6 18')}</button><button id="again" aria-label="Recommencer" hidden>${icon('M20 12a8 8 0 1 1-2.6-5.9M20.5 2.5v5h-5')}</button></div>`);
  const keep = () => dispatchEvent(new Event('keep')); // on quitte, on recommence, ou l'appli passe derrière : le score compte quand même
  addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => document.hidden && keep());
  const again = document.getElementById('again');
  document.getElementById('quit').onclick = () => { keep(); location.replace('../'); };
  again.onclick = () => { keep(); dispatchEvent(new Event('restart')); document.querySelector('button#stage')?.focus({ preventScroll: true }); };
  document.addEventListener('click', e => { if (e.target.closest('#go,#modes button,button#stage')) again.hidden = false; }); // dès la première partie
}
