# Happy Birthday Debashish 🎂

A birthday surprise in four scenes, styled as a starry midnight-and-gold night:

1. **Gift** – a wrapped gift box under the stars. Tap it and the lid pops off into the cake scene.
2. **Cake** – a candle-lit cake. Tap "Blow the candles" and they go out one by one with smoke, then confetti bursts.
3. **Party** – a sparkle transition into the celebration: rotating wishes from Shoaib, moving GIFs, confetti and balloons.
4. **Letter** – a cream paper letter with page-turn animation (any number of pages) and floating gold sparkles.

## Project structure

```
public/            frontend (what gets deployed)
  index.html       scenes and markup
  style.css        visuals and animations
  app.js           scene flow, candle blowing, letter pages
  config.json      name, sign-off, letter pages, GIFs
server.js          backend: Node.js server for local preview (no dependencies)
.github/workflows  GitHub Pages deployment of public/
```

## Run locally

```
npm start
```

Open http://localhost:3000.

## Edit the content

Everything personal lives in `public/config.json`:

- `pages` – the letter; each page is a list of paragraphs, add as many pages as you like
- `signoff` – the closing lines on the last page
- `gifs` – GIPHY IDs and captions for the party scene
- `wishes`, `from` – the rotating wishes in the party scene and who they're from

## Deploy

Pushing to `main` deploys `public/` to GitHub Pages via the workflow.

## Credits

- GIFs via GIPHY
