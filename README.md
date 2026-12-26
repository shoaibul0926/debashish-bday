# Happy Birthday Debashish 🎂

A birthday surprise in three scenes:

1. **Cake** – a candle-lit cake on a warm, decorated background. Blow into the mic (or tap) and the candles go out one by one with smoke, then the family cheers.
2. **Party** – a sparkle transition into the celebration: a real crowd sings Happy Birthday with on-screen lyrics, moving GIFs of people clapping and cheering, confetti and balloons.
3. **Letter** – a notebook letter with page-turn animation (any number of pages), soft piano playing in the background and floating hearts.

## Project structure

```
public/            frontend (what gets deployed)
  index.html       scenes and markup
  style.css        visuals and animations
  app.js           scene flow, candle blowing (Web Audio mic detection), audio, letter pages
  config.json      name, sign-off, letter pages, lyrics timing, GIFs, audio files
  audio/           singing, cheering and letter music
server.js          backend: Node.js server for local preview (no dependencies)
.github/workflows  GitHub Pages deployment of public/
```

## Run locally

```
npm start
```

Open http://localhost:3000. The mic needs `localhost` or HTTPS.

## Edit the content

Everything personal lives in `public/config.json`:

- `pages` – the letter; each page is a list of paragraphs, add as many pages as you like
- `signoff` – the closing lines on the last page
- `gifs` – GIPHY IDs and captions for the party scene
- `song`, `cheer`, `letterMusic` – audio files (swap in your own recording any time; adjust `lyrics` timings to match)

## Deploy

Pushing to `main` deploys `public/` to GitHub Pages via the workflow.

## Credits

- Crowd singing: "Club bar crowd singing Happy Birthday 05" by TRP (Freesound), CC0
- Cheer: "Clapping hurray" by starlite (Wikimedia Commons), public domain
- Letter music: Satie, "Gymnopédie No. 1", performed by Daria Baiocchi (Wikimedia Commons), CC BY-SA 4.0
- GIFs via GIPHY
