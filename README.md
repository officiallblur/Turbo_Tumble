# Twilight Tour

Open [Turbo Tumble](https://turbotumble.vercel.app/) in a browser with WebGL 2 enabled. You can also open the standalone **index.html** in Edge or Chrome. That file includes the game, preview and sound and works offline without installation.

### Install and play offline

Tap **Install game** on the starting grid. Accept the browser's installation prompt or follow the instructions shown. On iPhone or iPad, open the game in Safari, tap **Share**, then **Add to Home Screen**. Turn on **Open as Web App** if shown and tap **Add**.

Launch the installed game once while online and wait for **Ready offline** before disconnecting. The game saves the track, music, sound effects and preview on the device. Clearing the app's site data removes this copy. Open the game online again to restore it.

When a new version finishes downloading, choose **Update game** on the starting grid to load it. You can finish your race first. The update also takes effect once you close all open copies of the game and reopen it.

### Controls

Choose **Start Race** or press **Enter**. Select the controller icon to review the controls. **Track preview** plays the opening flyover from the supplied video.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Accelerate | W or ↑ | RT |
| Brake or reverse | S or ↓ | LT |
| Steer | A and D or ← and → | Left stick or D-pad |
| Hop or hold to drift | Shift | A or RB |
| Chain a boost during a slide | X | B or LB |
| Use item | Space | X |
| Look back | C | Y |
| Pause or resume | Esc or P | Start |
| Toggle audio | M | Pause menu |

### Landscape on phones

The game opens in landscape on phones. Hold your phone sideways. If your browser stays in portrait, the game turns the picture and touch controls together. Tap **Flip** on the grid or **Flip screen** in the pause menu to switch sides in this mode.

The first **Start Race** tap requests fullscreen on phones that support fullscreen orientation lock. If the phone rotates the browser itself, the game follows it automatically.

### Tilt steering on phones

Open the [HTTPS game](https://turbotumble.vercel.app/) on your phone. Hold the phone comfortably with the screen level from left to right. Tap **Tilt off** on the grid or in the pause menu and allow motion access if prompted. Once **Tilt on** appears, hold **Gas** and lower the left or right edge to steer. Larger tilts produce sharper turns.

Tap **Center** near the steering arrows to set a new resting angle. Rotating the screen also resets the center. The arrows still work with tilt enabled. To switch back, tap **Tilt on** in the pause menu. Tilt stays enabled for the current page session only.

Start accelerating just after the third red light to launch with a boost. Drift by holding Shift while steering. Release when the meter turns orange, or tap X while holding the slide to chain up to three boosts. Hop three times to remove TNT. The green strips launch turbo boosts. Wooden fruit crates increase speed and improve item effects at ten fruit.

## Scope

A single-player adaptation of the three-lap Twilight Tour race in the supplied gameplay clip. You race as N. Brio against seven computer drivers. The HUD uses excerpts of the clip for racer portraits, item artwork and the timer and fruit icons. The start and finish cues and optional flyover are from the clip. The race is rendered live using custom Three.js geometry, a track based on the minimap, assisted arcade steering, simulated rivals, and synthesized in-race audio. The course geometry, physics, item behavior, visuals and timings are approximations.

## Development

Install dependencies with `npm ci`, then run `npm run build` to regenerate both the standalone HTML and the installable web app. `npm start` builds and serves the web app at http://127.0.0.1:5197.

Vercel runs `npm run build` and serves `public/` at the HTTPS origin root. The hosted HTML loads a versioned game bundle. The service worker caches the full build and uses a revision derived from its own code and all the files it caches. For local PWA testing use the loopback server. Opening a file directly skips installation and service worker registration.

- `npm test` checks tilt steering, the circuit and the race simulation, including three full races.
- `npm run test:pwa` uses Edge to check installability, the install flow, offline playback and racing, and a simulated update.
- `node checks/icons.mjs` exports the PNG icons from `assets/app-icon.svg` using Edge. Run this after changing the logo and include the generated icons in the commit.
- `node checks/mobile.mjs` exercises touch controls, both landscape directions and simulated motion events in Edge.
- `node checks/look.mjs` exercises the built page in a headless installation of Edge.
- `node checks/scenes.mjs -1 300 510 896 1300 1900` renders selected views for visual inspection. The test harness is separate from the standalone game.

Three.js and font licenses are included in the generated HTML. The original video remains unchanged.
