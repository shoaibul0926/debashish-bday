# Happy Birthday Debashish 🎂

A birthday surprise in three scenes:

1. **Cake** – a candle-lit cake on a warm, decorated background. Tap "Blow the candles" and they go out one by one with smoke, then confetti bursts.
2. **Party** – a sparkle transition into the celebration: real Happy Birthday music, rotating wishes from Shoaib, moving GIFs, confetti and balloons.
3. **Letter** – a notebook letter with page-turn animation (any number of pages), soft piano playing in the background and floating hearts.

## Project structure

```
public/            frontend (what gets deployed)
  index.html       scenes and markup
  style.css        visuals and animations
  app.js           scene flow, candle blowing, audio, letter pages
  config.json      name, sign-off, letter pages, lyrics timing, GIFs, audio files
  audio/           birthday music and letter music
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
- `music`, `letterMusic` – party and letter audio files

## Deploy

Pushing to `main` deploys `public/` to GitHub Pages via the workflow.

## Credits

- Party music: "Cumpleaños Feliz - Happy Birthday To You" by Carlos Carty (Freesound), CC BY 4.0
- Letter music: Satie, "Gymnopédie No. 1", performed by Daria Baiocchi (Wikimedia Commons), CC BY-SA 4.0
- GIFs via GIPHY
