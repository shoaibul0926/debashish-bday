# Happy Birthday Debashish 🎂

A birthday surprise in four scenes, in a light ivory-and-gold style:

1. **Gift** – a wrapped gift box under the stars. Tap it and the lid pops off into the cake scene.
2. **Cake** – a candle-lit cake. Tap "Blow the candles" and they go out one by one with smoke, then confetti bursts.
3. **Party** – a sparkle transition into the celebration: rotating wishes from Shoaib, confetti and balloons.

Sound: a soft solo piano recording plays in the background after the gift opens (fades in, loops). Effects are natural, made from shaped noise: paper unwrapping, a breath blowing out the candles, page swishes and soft taps. Mute button top-right.
4. **Letter** – a cream paper letter with page-turn animation (any number of pages) and floating gold sparkles.

## Project structure

```
public/            frontend (what gets deployed)
  index.html       scenes and markup
  style.css        visuals and animations
  app.js           scene flow, candle blowing, letter pages
  config.json      name, sign-off, letter pages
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
- `wishes`, `from` – the rotating wishes in the party scene and who they're from

## Deploy

Pushing to `main` deploys `public/` to GitHub Pages via the workflow.

## Credits

- Background music: Erik Satie, "Gymnopédie No. 1", performed by Daria Baiocchi (Wikimedia Commons), CC BY-SA 4.0
