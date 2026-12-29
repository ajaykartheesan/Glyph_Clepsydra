# Glyph Clepsydra

A polished 2D ancient sandstone temple puzzle game built with pure **HTML5**, **CSS3**, **vanilla JavaScript**, and **Canvas 2D** — no frameworks or game engines.

Restore the ancient sanctum by controlling water reservoirs, operating siphons and auxiliary Valve C, balancing a fragile glowing crystal on a tilting beam, and counteracting shifting desert winds to unseal the Obelisk Gate.

---

## Gameplay

- **Hydraulics:** Toggle the top water drip into Basin A, open the main siphon (`A ⇄ B`), and use auxiliary **Valve C** (`B ⇄ C`) in multi-reservoir chambers.
- **Target Matching:** Keep every basin inside its glowing gold target tolerance band.
- **Crystal Balance:** Counter-tilt the beam against gravity and moving desert wind gusts to keep the fragile cyan crystal centered.
- **Gate Lock Seal:** Hold all reservoirs within target while keeping crystal stability at or above 35% until the **Lock Seal** reaches 100%.
- **Progression:** Win chambers to earn up to **3 stars**, beat your best score, and unlock subsequent chambers. Progress and settings persist in `localStorage`.

---

## Levels

| Chamber | Name | Reservoirs | Aux Valve C | Wind Profile | Phases | Time |
|---|---|---|---|---|---|---|
| **I** | Awakening | 2 (A, B) | No | Gentle breeze | 1 | 120s |
| **II** | Desert Trial | 2 (A, B) | No | Moving winds & gusts | 1 | 130s |
| **III** | Forgotten Chamber | 3 (A, B, C) | Yes | Shifting desert winds | 1 | 145s |
| **IV** | Storm of Sands | 3 (A, B, C) | Yes | Fierce sandstorms | 1 | 155s |
| **V** | Final Obelisk | 3 (A, B, C) | Yes | Heavy shifting storms | 2 | 190s |
| **VI** | Sanctum Apex | 3 (A, B, C) | Yes | Relentless sandstorms (`±4.5%` tol.) | 3 | 210s |

---

## Controls

| Input | Action |
|---|---|
| `Q` / `E` (or hold on-screen **TILT** buttons) | Tilt balance beam left / right |
| `F` (or **DRIP** button) | Toggle water drip into Basin A |
| `G` (or **SIPHON** button) | Toggle main siphon (`A ⇄ B`) |
| `T` (or **VALVE C** button) | Toggle auxiliary Valve C (Chambers III–VI) |
| `WASD` / Arrow Keys | Navigate menus & overlay buttons |
| `Space` / `Enter` | Activate focused button |
| `Esc` / `P` | Pause / resume game |

Full **mouse and touch** support is included, including continuous pointer-hold on the beam tilt buttons for mobile and tablet play.

---

## Setup & Local Play

No build step or package installation is required.

1. Clone or download this repository.
2. Open `index.html` directly in any modern desktop, tablet, or mobile browser — or serve it locally:
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

---

## Technology Stack

- **HTML5** — Semantic structure, overlays, and responsive `<canvas>` container
- **CSS3** — Ancient sandstone, dark brown, antique gold, cyan, and royal blue theme, smooth animations, responsive breakpoints, and `prefers-reduced-motion` support
- **Vanilla JavaScript (ES6+)** — Modular architecture:
  - `js/storage.js` — `localStorage` persistence & settings
  - `js/audio.js` — Procedural Web Audio API ambient soundtrack & SFX
  - `js/levels.js` — Configurable definitions for all chambers
  - `js/particles.js` — Ambient dust motes, wind sand streaks, splashes, and gate bursts
  - `js/renderer.js` — Canvas 2D temple, gate, reservoirs, pipes, beam, and crystal renderer
  - `js/game.js` — Fixed-feel game loop, physics, hydraulics, wind, and win/lose logic
  - `js/main.js` — UI wiring, keyboard navigation, mouse & touch controls

---

## Testing

Syntax-check all JavaScript modules using Node.js:

```bash
node --check js/storage.js
node --check js/audio.js
node --check js/levels.js
node --check js/particles.js
node --check js/renderer.js
node --check js/game.js
node --check js/main.js
```

Manual checklist:
- Main menu (`Play`, `New Game`, `Chambers`, `Controls`, `Settings`)
- Progressive unlocking and `localStorage` persistence across reloads
- Beam tilt (`Q`/`E` and touch-hold), drip (`F`), siphon (`G`), Valve C (`T`), pause (`Esc`/`P`)
- Audio toggles, volume slider, and reduced-motion mode

---

## GitHub Pages Deployment

All asset paths are relative (`css/style.css`, `js/*.js`), so the project deploys cleanly on GitHub Pages with no configuration changes:

1. Push the repository to GitHub (`main` or `master` branch).
2. Open **Repository → Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your default branch (`main` / `master`) and folder `/ (root)`, then click **Save**.
5. Wait ~1 minute and open the published GitHub Pages URL shown at the top of the Pages settings page.
