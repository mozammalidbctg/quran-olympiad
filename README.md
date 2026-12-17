# Quran Learning Platform — Olympiad Preparation Edition

A static, frontend-only Next.js app for learning 11 selected surahs and preparing for a Quran Olympiad. No login, backend, API, or database is required. Learning progress is stored in the current browser's Local Storage.

## Requirements
- Node.js 20.9+ (Node.js 22 LTS recommended)
- npm

## Run on Windows
1. Extract this ZIP.
2. Open the extracted `quran-learning-nextjs` folder in Terminal / PowerShell.
3. Run:

```bash
npm install
npm run dev
```

4. Open http://localhost:3000

If Windows says `'next' is not recognized`, dependencies have not been installed in this project folder. Run `npm install` there and wait until it finishes successfully, then run `npm run dev`.

## Production static export
```bash
npm run build
```
The static website is generated in `out/`. Upload the contents of `out/` to a static hosting provider.

## Free public hosting
This repository deploys automatically to GitHub Pages whenever changes are pushed to `main`:
[Open the learning site](https://mozammalidbctg.github.io/quran-olympiad/).

The GitHub Pages workflow builds the static export and publishes it at no hosting cost. To deploy another static host, build locally and upload the contents of `out/`.

## Olympiad practice features
- Child-friendly Bengali quiz companion messages.
- Optional browser text-to-speech for questions, hints, and feedback. Voice quality depends on the Bengali voices installed in the browser/device.
- Positive feedback for correct answers; hints and retry flow for incorrect answers.
- Level selection, round score, and Local Storage score history.
- Responsive layout and existing learning, games, memorization, and progress sections.

## Important content status
The supplied project contains 12 sample MCQs. The configured level question counts (11, 21, 30, 40, 50, 20, 20, 25, 25, 30) are targets, not completed question banks. The app clearly marks levels without sample questions as coming soon. Do not treat this edition as a complete Olympiad question bank yet.

The project does not fabricate full Arabic ayah text, translations, word-by-word glosses, or tafsir. Add those only after checking reliable Quran and translation sources. Browser speech synthesis is for quiz prompts only, not Quran recitation.

## Reset progress
Use the Reset button on the Progress page, or clear browser Local Storage key:
`quran-learning-static-v1`
