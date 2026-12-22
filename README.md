# Twilight Tour

Open **index.html** in Microsoft Edge or Chrome with WebGL 2 enabled. The complete game, preview and sound are embedded in the file. You can copy the file and play it offline.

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

The finished HTML needs no server. For source changes, install dependencies with `npm ci`, then run `npm run build` to regenerate the HTML. `npm start` builds the game and serves the page on the loopback interface at http://127.0.0.1:5197.

Vercel runs `npm run build` and serves the generated `public/` directory. Its `index.html` contains the same self-contained game as the offline copy at the project root.

- `npm test` checks tilt steering, the circuit and the race simulation, including three full races.
- `node checks/mobile.mjs` exercises touch controls, both landscape directions and simulated motion events in Edge.
- `node checks/look.mjs` exercises the built page in a headless installation of Edge.
- `node checks/scenes.mjs -1 300 510 896 1300 1900` renders selected views for visual inspection. The test harness is separate from the standalone game.

Three.js and font licenses are included in the generated HTML. The original video remains unchanged.
