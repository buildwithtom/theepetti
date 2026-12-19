# Theepetti · തീപ്പെട്ടി

Nine matches in a little box from Cochin. Slide the drawer open, pick a match, then strike it against the rough edge. Save one for the end.

<img src="./src/assets/label.webp" width="480" alt="Theepetti No. 9, a vintage tiger label with palms and a red sunburst">

## Play

- Swipe the box open or tap it. Pick any remaining red tip.
- Swipe quickly to the right. A slow strike lets you try again with the same match.
- Drag a burning match to move it. Its flame follows the wood as it chars.
- Tap to extinguish it, let it burn down, or enable the microphone and blow.
- Use the circular arrow for nine fresh matches.

The instruction below the box is also a button. Space and Enter advance the interaction. Motion, vibration and microphone support depend on your browser and device.

## Run locally

Use Node.js 22.13 or newer and npm.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

The production build is a self-contained `dist/index.html`. Serve it over HTTPS for microphone and motion access. The app works at a subpath, including a GitHub Pages project URL.

## How it works

- Strict TypeScript and Vite. The state machine in `src/game.ts` handles strike thresholds, match inventory and timing.
- Three.js projects the box and drawer into Canvas 2D. The inverse transformation maps touches back to individual matches.
- A GLSL fragment shader animates the flame. Layered Canvas contours take over if WebGL is unavailable.
- Web Audio generates the sliding, striking and crackling sounds locally. The optional microphone checks sustained sound levels, so a loud room may also put a match out. Microphone audio is never recorded or uploaded. Input stops when the tab is hidden.
- The tiger label and walnut texture were generated for this project. Fraunces, Noto Serif Malayalam and IBM Plex Mono are bundled locally through Fontsource.

See [third-party notices](THIRD_PARTY_NOTICES.txt) for license information.
