# Guided Farm - constructive critique and report card

> Targets: `src/_astro/src/islands/GameScreen.tsx`, `components/game/farm-board.tsx`, `farm-summary.tsx`, `suggestions-panel.tsx`, `selected-entity.tsx`, `plan-tray.tsx`, `workforce-panel.tsx`, `achievements-panel.tsx`, `journal-panel.tsx`, `game/suggestions.ts`, `game/tutorial.ts`, `game/juice.ts`, `game/onboarding.ts`, `game/action-catalog.ts`.

## Verdict

The engine underneath is deep and real, but the screen is the *Manual cockpit wearing friendly labels*. It has not crossed the "convenient chasm" into a game. It barely clears *Usable* on the project's own lens.

What is already good and must be protected:

- The simulation is real: dozens of legitimate agricultural verbs (soil tests, lime, tillage systems, hedged grain, mite windows, seed licences).
- Preview-before-commit exists (`action-dialog.tsx` + plan preview).
- Honesty is high: estimate-vs-settled language, "this is game progress, not part of the score", fidelity badges.
- Accessibility intent is real: `aria-live` journal, non-colour-only health bands, reduced-motion CSS, keyboard-focusable map cells.
- A plain-language layer (`language.ts`, `glossary.ts`, `hints.ts`) and a suggestion engine (`suggestions.ts`) exist, but are underused.
- Mode separation from Manual and the AI cockpit is clear.
- The benchmark-integrity surface (comparability, honesty about estimates) is the strongest area of the whole product.

The problem is almost entirely presentation, structure and game design on top of the engine.

## Five core diagnoses

### 1. It is a cockpit in a costume
- `workforce-panel.tsx` renders crew buttons with raw tool names: `hire_worker`, `manage_workforce`, `train_worker`, `fire_worker`.
- The HUD exposes `rulesetId`, `observability: full`, `catalog 7f3a...`, `world world-1 - cache v1`.
- The action wall asks a day-1 player to *Force a molt*, *Set layer lighting*, *Bind a bulk tank*, *Read the welfare report* or *Open a futures position*.

### 2. No hierarchy, so no attention
Every panel is the same card at the same weight. The map is a big empty box, "What will you do?" is a wall, "Today at the farm" duplicates it, and "First week"/"Milestones" sit below the fold. There is no focal surface and no next action.

### 3. The game is not visible or feelable
No crops drawn, no animals, no barn, no trees, no tractor, no sunrise, no sound, and only two CSS animations (`fb-rise`, `fb-pulse-dot`). The map renders a grey rectangle for a fallow field. The reward for acting is a journal text line. A farming game's core pleasure is *visible transformation of a place you care about*, and this screen never transforms.

### 4. Choice is overwhelming and unbeatable
`partitionActionGroups` (`action-catalog.ts`) only hides groups with *zero* available actions; everything else renders flat. Ninety-plus buttons, no cost, no context, sorted only by availability then alphabetically. Meanwhile the suggestions that could guide are in another column and repeat: "Handle get_elevator_slots" appears five times because `suggestions.ts` dedupes only pest/weather alerts.

### 5. Progression is a checklist, not a game
"First week" is `[ ] Plant a crop`. "Milestones" is `locked / locked / locked` with "this is game progress, not part of the score". Honest, but it tells the player the progression does not count. No rewards, no unlocks, no ceremony, no streak, no arc, no character to become.

Supporting leaks: **language** (engine vocabulary everywhere) and **time** (no cost per action, four different ways to advance, no day-transition moment).

## Report card (45 aspects)

### Structure and information architecture

| Aspect | Grade | Why |
|---|---|---|
| Visual hierarchy | D- | 12+ identical cards, no focal point. |
| Density / cognitive load | F | ~100 button-sized choices plus 8 stacked panels on day 1. |
| Information architecture | D | State, metadata, actions, logs, progression share one grid. |
| Navigation and wayfinding | C- | Two nav bars (sidebar + 8 top buttons); Office/Shop/Records/More tools/Handbook hide everything important. |
| Consistency | D | Date shown three ways; field verbs in three places; time-advance in four places. |
| Redundancy | D | "10 actions left" three times; "Guided Farm" three times; `Convert a field to energy` twice. |

### Game feel

| Aspect | Grade | Why |
|---|---|---|
| Core loop clarity | D | No visible See -> Choose -> Act -> Reward loop. |
| Turn / round economy | D | "One round" is engine jargon; no per-action cost; no round pips. |
| Primary CTA | D- | The only filled button is "Office". |
| Juice and feedback | D | `juice.ts` defaults to level 2 but only two effects exist. |
| Motion and animation | D- | Two CSS animations in the whole screen. |
| Sound and music | F | Absent. |
| Map and spatial legibility | D- | A grey rectangle labelled F-001 with ASCII chrome `+-- farmstead map --+`. |
| Art direction and identity | F | No illustration, no farm palette, no sprites; mono terminal type dominates. |
| Typography for play | D+ | Monospace for HUD, map header, entity cards, worker ids. |
| Colour and theming | C | Mostly greyscale; the phase gradient is the only warmth. |
| Delight and memorability | F | Nothing here is memorable or shareable for fun. |

### Learnability and language

| Aspect | Grade | Why |
|---|---|---|
| First-run / onboarding | D | Four walls of text in a dialog. |
| Progressive disclosure | D | Every system visible on day 1. |
| Plain language | D | `hire_worker`, `get_elevator_slots`, "dispatcher batches the work", "calls", "round", "fidelity", "ruleset". |
| Terminology consistency | C- | Chore / action / call / round / tool overlap. |
| Glossary / handbook | B- | Real content, buried behind a top-bar button. |
| Educational value | C+ | Agronomy is in the engine, rarely taught where it matters. |

### Progression and motivation

| Aspect | Grade | Why |
|---|---|---|
| Objectives / quests | C- | Static checklist, no reward, no unlock, no ceremony. |
| Achievements / milestones | C- | Locked badges described as not counting. |
| Long-term progression | D- | No unlocks, levels, titles or season arc. |
| Narrative and characters | F | None. |
| Crew presence | D | Raw tool list with `hire_worker` as button text. |

### Actions and agency

| Aspect | Grade | Why |
|---|---|---|
| Action discoverability | C- | Everything is discoverable, which is the problem. |
| Action economy legibility | D | No prices, round cost, time cost or blocked reason on the button face. |
| Meaningful choice | C- | A hundred options is a menu, not a choice. |
| Suggestion quality | D- | Repeated raw engine text. |
| Error prevention | B- | Preview + confirm dialogs are a strength. |
| Error recovery | B- | Reasons and tooltips exist; language uneven. |
| Outcome preview | B+ | The best player-facing part of the build. |

### Systems and craft

| Aspect | Grade | Why |
|---|---|---|
| HUD / status | C- | Ruleset, fidelity, catalog hash, world scope, horizon compete with cash and weather. |
| Money and number formatting | C | Raw mono strings; no deltas or emphasis. |
| Weather and season presence | C | Text only; no iconography or feel. |
| Journal / feedback log | C | Tabbed log; `Alerts (23)` on day 1 is alarming, not informative. |
| Alerts triage | D | 23 alerts on the morning of day 1; repeated elevator messages. |
| Market / shop access | B- | Functional but buried. |
| Accessibility | B- | Good intent undermined by 10px text and density. |
| Keyboard and shortcuts | C+ | Escape and Cmd+Enter exist; no hint map or palette. |
| Responsive / mobile | Inc | Untested here. |
| Performance | Inc | Not measured here. |
| Benchmark integrity and trust | A- | Comparability and honesty. Strongest area. |
| Mode separation | B+ | Clear distinction from the other modes. |
| Replayability | D | Nothing pulls you into another season except the score report. |

**Aggregate: D+** for the player-facing experience, on top of a **B+** engine.

## The A+ plan in one paragraph

Subtract first, restructure second, add feel third. Remove 70% of the screen, give the rest a frame, make one loop legible, then juice it. Phases: **0** stop the bleeding (pure subtraction), **1** the game frame (layout), **2** legible action economy, **3** first ten minutes (learnability), **4** feel (juice within policy), **5** identity (ASCII/MUD art direction), **6** progression that matters (cosmetic unlocks), **7** polish and accessibility, **8** validation without playtesters (heuristic pass, cognitive walkthrough, cold-start self-test, error injection, instrumentation).

Quick-win split:

- One afternoon (D+ -> C+): phase 0.
- One week (C+ -> B+): phases 1-2 (highest leverage; changes what the player sees and chooses without touching the engine).
- Two to four weeks (B+ -> A/A+): phases 3-6.

What not to do: add more panels, fix density with tooltips, add XP that changes the benchmark, or build elaborate art before the loop is legible.
