# Encore une !

Neuf petits jeux mobiles, sans pub, sans compte, sans traceur, jouables hors ligne.

- Jouer en local : `python3 -m http.server`, puis http://localhost:8000
- Tester les règles d'un jeu : `node <dossier>/test.mjs`
- Ajouter un jeu : un dossier, une ligne dans `GAMES` de `index.html` et de `sw.js`
- `maison.js` ajoute à chaque jeu les boutons « Quitter » et « Recommencer »

## Switch (`switch/`)

La règle change tout le temps. Ajouter un mini-défi : une fonction de plus dans `TYPES` (`switch/rules.js`). Ajouter un twist : une ligne dans `TWISTS`, son effet en CSS.

## Stack Rush (`stack/`)

Le deuxième jeu : empiler les étages d'un gâteau, ce qui dépasse est coupé. Règles dans `stack/rules.js`, test avec `node stack/test.mjs`.

## Aimant (`aimant/`)

Le troisième jeu : la pêche à l'aimant. Maintenir attire tout, y compris les mines ; lâcher met le butin à l'abri. Moteur dans `aimant/rules.js`, équilibrage vérifié par des robots avec `node aimant/test.mjs`.

## Bulle (`bulle/`) et Range-moi ça (`range/`)

Bulle : 10 secondes pour gonfler des bulles de chewing-gum et lâcher avant qu'elles éclatent. Range-moi ça : glisser chaque objet dans le bon carton, le critère change à chaque pièce rangée. Les deux partagent `commun.js` et `commun.css`. Tests : `node bulle/test.mjs` et `node range/test.mjs`.

## Planque ! (`planque/`)

Stand de tir western : tirer sur les bandits masqués, épargner les civils, on est planqué d'office, tirer met à découvert un instant. Règles dans `planque/rules.js`, équilibrage vérifié par des robots avec `node planque/test.mjs`.

## Canarde ! (`canarde/`)

Stand de tir de fête foraine : trois rangées de cibles défilent, une commande dit laquelle abattre (« 2 lapins bleus », « 1 canard à lunettes »). Test : `node canarde/test.mjs`.

## Contre mon ombre (`ombre/`)

Combat à un bouton : toucher pour sauter, toucher encore pour foncer, un coup suffit. L'ombre retient les coups gagnants du joueur et les lui ressert. Quatre combattants, trois pouvoirs chacun (`HEROES` dans `ombre/rules.js`) ; un pouvoir coûte une énergie, et gagner avec, c'est se le faire voler. Un coup en pleine tête donne le pied de feu à la manche suivante. Mode deux joueurs sur le même téléphone. Équilibrage vérifié par des robots : `node ombre/test.mjs`.

## BOUM (`boum/`)

Des blocs tombent, mais une ligne pleine ne disparaît pas : elle devient de la dynamite. Le joueur choisit quand tout faire sauter ; si la pile touche le haut, la charge est perdue. Équilibrage de la gourmandise vérifié par des robots : `node boum/test.mjs`.
