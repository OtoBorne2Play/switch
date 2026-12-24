# Switch

Un jeu mobile où la règle change tout le temps. Parties d'une minute, sans pub, sans compte, sans traceur. Jouable hors ligne.

- Jouer en local : `python3 -m http.server`, puis http://localhost:8000
- Tester les règles : `node test.mjs`
- Ajouter un mini-défi : une fonction de plus dans `TYPES` (`rules.js`)
- Ajouter un twist : une ligne dans `TWISTS` (`rules.js`), son effet en CSS (`index.html`)
- Mettre en ligne : GitHub, Settings, Pages, branche `main`, dossier racine

## Stack Rush (`stack/`)

Le deuxième jeu : empiler les étages d'un gâteau, ce qui dépasse est coupé. Règles dans `stack/rules.js`, test avec `node stack/test.mjs`.

## Aimant (`aimant/`)

Le troisième jeu : la pêche à l'aimant. Maintenir attire tout, y compris les mines ; lâcher met le butin à l'abri. Moteur dans `aimant/rules.js`, équilibrage vérifié par des robots avec `node aimant/test.mjs`.
