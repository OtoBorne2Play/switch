// Ajoute à chaque jeu un bouton vers la page d'accueil, à côté de ses réglages.
document.getElementById('opts').insertAdjacentHTML('afterbegin', `<a href="../" aria-label="Tous les jeux" style="display:grid;place-items:center;width:48px;height:48px;border-radius:14px;background:#fff;color:#2b1f4d;pointer-events:auto">
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2 1.5 11.2l1.9 2.2L5 12v9h5.5v-6h3v6H19v-9l1.6 1.4 1.9-2.2z"/></svg></a>`);
