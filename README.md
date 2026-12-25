# Theepetti

[Play on GitHub Pages](https://buildwithtom.github.io/theepetti/)

Nine matches in a little box. Slide the drawer open, pick a match, then strike it against the rough edge. Save one for the end.

<img src="./src/assets/label.webp" width="30%" alt="Tiger No. 9, a vintage tiger label with palms and a red sunburst">
<img src="./src/assets/heavy.webp" width="30%" alt="Heavy, a decorated red Kerala goods lorry">
<img src="./src/assets/minnal.webp" width="30%" alt="Minnal, lightning over a striped lighthouse">

## The collection

Choose any of the three labels at the bottom of the table. You can switch even as a match burns. The burn continues, the count stays the same and spent matches keep their original wood. The browser remembers the last box you picked when local storage is available.

| Box | Matches | Striker | Flame |
| --- | --- | --- | --- |
| Tiger | Classic red tips and pale wood | Brown crosshatch | Gold |
| Heavy | Thick, long sticks with amber heads | Tyre tread | Wide orange flame |
| Minnal | Slim, short sticks with blue heads | Dotted navy strip | Tall electric blue flame |

## Play

- Swipe the box open or tap it. Pick any remaining match.
- Swipe quickly to the right. A slow strike lets you try again with the same match.
- Drag a burning match to move it. Its flame follows the wood as it chars.
- Tap to extinguish it, let it burn down, or enable the microphone and give a short puff towards the phone’s mic. A gentle breath bends the flame.
- Tap **Shake** with the box open or closed. On a phone, allow motion using the phone icon if shown, then shake to hear the sticks inside. The rattle gets quieter as the tray empties.
- Select **Candle**, strike a match, then drag the flame to the wick or tap the table. The candle stays lit until you blow, tap, switch Candle off or refill the box. One candle costs one match.
- Toggle **Dark room** at any time. Move the flame to cast shadows on the wood, then try tilting your phone or dragging through the smoke.
- Use the circular arrow for nine fresh matches.

Whenever the mic is off, a glowing ring and a short prompt point to it. Tap the mic or its caption to request access. If permission is blocked, check the browser’s site settings. Tapping a lit match still works without microphone access.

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
- Web Audio generates the sliding, rattling, striking and crackling sounds locally. The optional microphone measures sound in 24 ms windows using an AudioWorklet, with an analyser fallback. Detection adapts to background noise and filters out sharp clicks and repeating tones. Gusts, fans and other noisy sounds can still mimic breath. Microphone audio is never recorded or uploaded. Input stops when the tab is hidden.
- The flame position drives the light across the table, brass holder and wax. Smoke rises in a short trail that responds to tilt, drags and continued breath. Motion readings are processed on the device.
- The three labels and walnut texture were generated for this project. Oswald and Special Elite are bundled locally through Fontsource.

See [third-party notices](THIRD_PARTY_NOTICES.txt) for license information.
