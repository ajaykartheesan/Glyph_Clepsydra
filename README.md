# GLYPH CLEPSYDRA (G1685)

An atmospheric 2D ancient temple puzzle-and-balance adventure built with pure **HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas 2D, and Web Audio API**.

---

## Storyline & Concept

Deep within the sandstone halls of Sanctuary G1685 lies an ancient hydraulic clockwork—the **Clepsydra Network**—paired with a fragile cyan resonance crystal balanced atop a carved fulcrum beam. As chamber sands drain away and desert winds surge through the temple arches, you must regulate the water flow between interconnected sandstone vessels, stabilize the crystal against shifting gusts, and unseal the **Ancient Gate** across five escalating sanctuary chambers culminating in the **Final Obelisk**.

---

## Objectives & Core Gameplay Mechanics

- **Two-Node & Three-Reservoir Water Management**:
  - Toggle the overhead **Drip Spout** (`F`) to charge **Vessel A**, and control the floor **Main Siphon** (`G`) to equalize water between **Vessel A** and **Vessel B**.
  - Multi-reservoir chambers (**Chamber 03** and **Chamber 05**) introduce an auxiliary third reservoir (**Cistern C**) connected via **Valve C** (`T`), requiring multi-stage alignment before the gate can open.
  - Built-in safeguards prevent invalid volumes and vessel overflow.
- **Real-Time Target Matching & Tolerance**:
  - Each vessel shows its live percentage, target line marker, and real-time matching status (`Water level too low`, `Water level too high`, `Levels matched!`).
  - All active chambers lock cleanly within configurable tolerances (`±3%` on Levels 1, 2, 3, and 5; `±2.5%` on Level 4).
- **Crystal & Tilting Beam Physics**:
  - A glowing cyan crystal rests on a rotating sandstone balance beam (`±15°` limit) governed by gravity torque, momentum, damping, and friction.
  - Counter-balance continuously with `Q` / `E` (or by pressing and holding either half of the beam via mouse or touch) to keep crystal stability out of `WARNING` and `CRITICAL` danger. Dropping the crystal off the beam ends the attempt.
- **Dynamic Wind, Gusts & Storms**:
  - Starting in Level 2, directional desert winds, subterranean drafts, and severe Level 4 storms push the crystal and beam while blowing sand and eroding masonry.
  - Visual and audio warnings appear cleanly before strong gusts strike.
- **Ancient Gate, Timer, Scoring & Saved Progression**:
  - Matching all required vessels and stage trials unlocks and slides open the Ancient Gate.
  - Chamber scores combine objective unlock (`+100`), average crystal stability bonus (`+150` max), and remaining time bonus (`+2/sec`).
  - Unlocked levels, completed chambers, best scores, and audio/accessibility settings persist locally in `localStorage`.

---

## Five Sanctuary Chambers

| Chamber | Name | Difficulty | Environment Theme | Water Targets & Challenge | Timer | Wind / Crystal |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **01** | **Awakening** | Easy | Ancient sandstone chamber | `A: 25% → 50%`, `B: 25% → 50%` (`±3%`, Siphon open) | `02:30` | Calm air • Crystal centered (`0.0`) |
| **02** | **Desert Trial** | Medium | Open desert temple | `A: 30% → 65%`, `B: 30% → 45%` (`±3%`, close Siphon at `45%`) | `03:00` | Shifting winds & gusts (`0.28 → 0.85`) • Offset `-0.18` |
| **03** | **Forgotten Chamber** | Medium–Hard | Underground vault | 3 stages (`A: 15% → 75%`, `B: 25% → 55%`, `C: 65% → 45%`, `±3%`) | `03:30` | Escalating subterranean drafts (`0.24 → 0.72`) • Offset `+0.22` |
| **04** | **Storm of Sands** | Hard | Storm-swept temple | `A: 15% → 75%`, `B: 50% → 45%` (`±2.5%`, drain excess B via Siphon) | `03:45` | Severe sandstorms (`0.38 → 0.94`) • Offset `-0.22` |
| **05** | **Final Obelisk** | Expert | Gilded obelisk sanctum | 3 trials (`C→B 55%`, `4.0s` Crystal Trial, `A: 80% / B: 60% / C: 55%`, `±3%`) | `04:15` | Intense gusts (`0.30 → 0.88`, stage scaling) • Offset `+0.25` |

---

## Controls

| Action | Keyboard | Mouse / Touch |
| :--- | :--- | :--- |
| Balance Crystal / Tilt Beam | `Q` (left tilt) / `E` (right tilt) | Press & hold left or right side of the tilting beam |
| Toggle Water Drip | `F` | Click Drip Spout / Vessel A or `💧 Start Drip` button |
| Toggle Main Siphon (`A ↔ B`) | `G` | Click Siphon pipe / Vessel B or `🔀 Siphon` button |
| Toggle Auxiliary Valve (`C ↔ B`, Lv 3 & 5) | `T` | Click Cistern C or `⚗ Valve C` button |
| Select / Focus Element | `WASD` or Arrow Keys (`←` `→` `↑` `↓`) | Hover / Click interactive chamber elements |
| Activate Focused Element | `Space` or `Enter` | Click focused object |
| Pause / Resume Game | `Esc` or `P` | Click `⏸ Pause` / `RESUME` |
| Restart Current Chamber | — | Click `↺ Restart` in header, Pause menu, or Fail/Complete dialog |

---

## Technology Stack

- **Markup & Styling**: Semantic HTML5, CSS3 Grid/Flexbox, responsive media queries, keyframe modal animations
- **Logic & Physics**: Classic modular Vanilla JavaScript (`'use strict'` IIFEs, delta-time simulation, `localStorage` persistence)
- **Graphics**: HTML5 Canvas 2D (`1200×640` virtual stage with uniform DPI-aware viewport scaling)
- **Audio**: Pure procedural **Web Audio API** synthesis (`js/audio.js`) generating all adaptive music themes and sound effects at runtime

Zero external frameworks, bundlers, package managers, or third-party runtime dependencies are required.

---

## Project Structure

```text
Glyph_Clepsydra/
├── index.html               # Screens (Menu, Level Select, Codex, Settings, Gameplay & Modals)
├── README.md                # Project documentation
├── css/
│   └── style.css            # Temple styling, HUD grid, modals, reduced motion & breakpoints
└── js/
    ├── audio.js             # Adaptive procedural music themes & 11 rate-limited SFX
    ├── balance.js           # Tilting beam physics, crystal momentum, stability states
    ├── clepsydra.js         # Vessels A/B/C, droplets, splashes, siphon, gate & stage rules
    ├── collision.js         # Virtual-stage hit-testing, beam/crystal/droplet/gate collisions
    ├── controls.js          # Keyboard, mouse & touch input controller with anti-stuck resets
    ├── main.js              # Central loop, progression, persistence, HUD sync & audio hooks
    ├── renderer.js          # Layered sandstone, water, crystal, wind/storm & portal renderer
    ├── scoreManager.js      # Chamber & campaign score calculation with duplicate-award guards
    ├── stateManager.js      # Centralized state machine (MAIN_MENU..GAME_OVER)
    ├── wind.js              # Elapsed-time desert wind, gust schedule & erosion simulation
    └── levels/
        ├── level1.js        # Level 1: Awakening
        ├── level2.js        # Level 2: Desert Trial
        ├── level3.js        # Level 3: Forgotten Chamber
        ├── level4.js        # Level 4: Storm of Sands
        └── level5.js        # Level 5: Final Obelisk
```

---

## Installation & Execution

Because Glyph Clepsydra uses classic deferred `<script>` tags with zero ES module CORS restrictions or build tools:

### Option 1: Direct Browser Open
1. Clone or download the repository folder.
2. Open `index.html` directly in any modern browser (double-click or `File → Open File...`).

### Option 2: Local Static Server (Recommended)
Run any lightweight HTTP static server from the repository root:

```bash
# Python 3
python -m http.server 8080

# Or Node.js serve
npx serve .
```

Then visit `http://localhost:8080` in your browser.

---

## Browser Compatibility & Responsive Design

- **Desktop & Laptop Browsers**: Google Chrome, Microsoft Edge, Mozilla Firefox, and Apple Safari (ES6 + HTML5 Canvas 2D + Web Audio API).
- **Tested Viewport Layouts**: Optimized across Desktop (`1920×1080`, `1366×768`), Laptop (`1280×720`), Tablet (`768×1024`), and Mobile (`390×844`, `360×800`) viewports with wrapping header controls, compact mobile HUD rows, scrollable overlays, and continuous touch beam-tilt controls.

---

## Features & Accessibility

- **Adaptive Temple Soundtrack**: Three distinct original procedural themes (`Sanctuary Calm` for Levels 1–3/menus, `Sandstorm Tension` for Level 4, `Final Obelisk Sanctum` for Level 5), starting only after user click or keydown gesture.
- **11 Cooldown-Guarded Sound Effects**: Water droplets, siphon flow, level match chord, gate unlock rumble, crystal recovery ping, instability warning, shatter, wind gusts, UI clicks/navigation chimes, level completion fanfare, and Final Victory fanfare.
- **Audio & Motion Settings**: Independent **Master**, **Music**, and **SFX** sliders + mute toggles, **Ambient Dust & Glyph Glow** toggle, and **Reduced Motion** accessibility toggle (also honoring OS `prefers-reduced-motion: reduce`), persisted in `localStorage`.
- **Pause & Tab Safety**: Pressing `P` or `Esc` freezes gameplay timers, physics, water flow, particles, and gameplay audio cleanly; switching browser tabs pauses background music scheduling cleanly via `visibilitychange`.
- **Keyboard Accessibility**: Full tab navigation with `:focus-visible` outlines, `aria-pressed`/`aria-valuenow` status updates, and `aria-modal="true"` dialogs.

---

## Testing & Verification

Automated verification runs in **Node.js** using `node --check` syntax validation and a multi-suite `vm` harness simulating DOM, `localStorage`, Canvas 2D calls, and Web Audio nodes across Phases 4 and 7–19:
- **Syntax validation**: `node --check` passes across all 15 JavaScript files (`js/*.js` and `js/levels/*.js`).
- **Automated Suites**: Phase 4 & Phases 7–19 scripts verify menus, controls (keyboard/mouse/touch), collision detection, game-state transitions, water/siphon/crystal physics, wind gusts/storms, HUD/score/timer, sequential Level 1–5 completion, Grand Victory, locked-level enforcement, reload persistence, audio unlock/themes/SFX cooldowns, and responsive viewport scaling with zero console errors.
- *Manual browser recommendation*: Visual compositing (`shadowBlur` glow, CSS animations), audible Web Audio tone balance through physical speakers, and touchscreen gesture ergonomics should also be spot-checked directly in a live desktop/mobile browser.

---

## Credits & Asset Licensing

- **Original Code, Graphics & Audio**: All game logic, 2D Canvas illustrations/animations, inline SVG emblems, and procedural Web Audio synthesis (`js/audio.js`) were created specifically for **Glyph Clepsydra (G1685)**.
- **Fonts**: Uses built-in system serif and sans-serif font stacks (`Palatino Linotype`, `Book Antiqua`, `Palatino`, `Georgia`, `Segoe UI`, `Roboto`)—zero external webfont files or third-party font packages are bundled.
- **Copyrighted Content**: Zero copyrighted music, commercial images, external sprites, or third-party sound files are used in this repository.
