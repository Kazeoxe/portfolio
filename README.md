# yo, j'ai enfin rework mon portfolio

Un portfolio qui simule un vieux OS CRT. Tout l'UI est dessiné sur canvas — pas de composants HTML, pas de lib UI. Le fond passe dans un shader WebGL pour l'effet de distorsion barrel.

## Comment ça marche

Deux layers canvas WebGL empilés : un pour la vidéo de fond (background.mp4 rendu sous Blender), un pour l'OS. Chaque frame, le canvas 2D est redessiné, uploadé en texture WebGL, puis le shader applique la courbure CRT. Les clics passent par la transformation inverse du barrel pour tomber juste sur les hitboxes.

Tout l'état de l'animation est dans des refs React — pas de re-renders inutiles pendant la boucle RAF.

## Stack

- React 19 + TypeScript + Vite
- Canvas 2D pour tout l'UI
- WebGL + GLSL pour la distorsion barrel
- Blender 5.0 pour les scens de fond
- Press Start 2P comme police

## Structure

```
src/crt/
├── canvas/     ← tout le dessin (renderOsFrame dispatche vers les draw*Content)
├── webgl/      ← pipeline barrel distortion
├── input/      ← click / hover / hitbox detection
└── i18n.ts     ← traductions fr/en/es
```

## Lancer le projet

```bash
npm install
npm run dev
```
