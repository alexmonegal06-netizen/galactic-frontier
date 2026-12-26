# Senyal d’Halia

(Abans es deia «Galactic Frontier»: el repositori, l’adreça i la clau de la partida desada conserven aquell nom.) En anglès, «Signal from Halia».

**Juga-hi:** https://alexmonegal06-netizen.github.io/galactic-frontier/

Joc d'exploració espacial en 3D, en català, per a PC i mòbil. Segueixes el senyal d'una galàxia que ja no existeix.

## Jugar
Obre `dist/index.html` al navegador. És un sol fitxer.

## Compilar
```
npm install
npm run build
```

## On és cada cosa (`src/`)
- `main.js`: bucle principal, història i qualitat gràfica automàtica
- `space.js`: espai, estació i combat
- `surface.js`: planetes, aterratge, caminar i puzles
- `models.js`: naus, plantes, criatures i cel, tot generat per codi
- `ui.js`, `style.css`, `index.html`: pantalla i menús
- `cave.js`: coves dels planetes
- `race.js`: curses d'anelles
- `story.js`: capítols, personatges i pintures de la nau
- `guide.js`: inici guiat, pas a pas
- `traffic.js`: naus de pas, comerç i rescats
- `missions.js`: feines generades per regles
- `data.js`: planetes, espècies, minerals i textos
- `audio.js`, `input.js`, `post.js`, `fx.js`, `state.js`, `util.js`: so, controls, efectes i partida guardada
