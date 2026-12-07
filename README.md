# Bored

A small collection of toys, tricks and games for when you are bored. No feed, no sign-up.

**Play it:** https://mubarak-d.github.io/

## What's inside

Eleven rooms:

- Jump-start: a two-minute reset (move, breathe, look, get curious, make a tiny plan)
- Fidget Lab: pop bubbles, spray gravity, fling blobs
- Mind Tricks: your brain versus a colour word
- Boredom Type: ten questions to find out what kind of bored you are
- Illusions: four things your eyes get wrong
- Myth Check: real or myth, 48 claims, ten at a time
- Challenges: hold, react, resist, then do nothing
- Arcade: Simon says and a twenty second target dash
- Roulette: spin for a dare from fifty
- Doodle Pad: a random prompt and a blank page
- The Zoom: an endless zoom, unlocked by earning 3 trophies

There are also Trophies and Scores pages.

## Good to know

Your name, email and scores stay in your browser. The Jump-start routine is a small boost, not a medical cure.

## Tech stack

Vite, vanilla JavaScript, GSAP, Motion, Barba.js, Fredoka / Nunito / Permanent Marker fonts.

## Getting started

```bash
npm install
npm run dev       # generates pages, then starts Vite
npm run build     # generates pages, then builds to dist/
npm run preview
```

No environment variables or tests.

## Project structure

```text
gen.mjs       Source of truth for rooms. Stitches pages/<room>.html into full pages
              with a shared shell and writes src/rooms-meta.json
pages/        One HTML fragment per room
src/          main.js, store.js (local storage), data.js, rooms/*.js, style.css
public/       Favicon, OG image, robots.txt, sitemap.xml
*.html        Generated pages in the repo root
```

Edit `gen.mjs` or `pages/`, not the generated root `.html` files. They are overwritten by `npm run gen`.

## Deployment

The production build is published to the `Mubarak-D.github.io` repository, which serves it at the site root.
