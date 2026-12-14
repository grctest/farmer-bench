# Phase 1 - the game frame (layout restructure)

> Status: implemented. See [05-implementation-log.md](05-implementation-log.md).

## Goal

Make the screen read as a game surface with one focal point instead of a dashboard grid. The farm is the stage, the actions are the controller dock, and every reference panel is one layer down in an on-demand tray.

Target grades moved: visual hierarchy D- -> A-, information architecture D -> A-, primary CTA D- -> B+, redundancy D -> B-, HUD C- -> B.

## Structure

```
+---------------------------------------------------------------+
| HUD strip: farm - day/phase - season/date - cash - weather     |
|            round pips - [Next phase ->] [Rest...] [More v]     |
+---------------------------------------------------------------+
| since-last-turn banner (only when something changed)           |
+-------------------------------------------+-------------------+
| FARM MAP (largest surface, ASCII frame)    | TRAY (on demand)  |
|                                           | Home | Journal |  |
| selected entity card                      | Quests | Crew |   |
|                                           | Plan              |
| ACTION DOCK                               |                   |
|  recommendation hero                      | one panel at a   |
|  filter row + search                      | time             |
|  intent groups of compact chips           |                   |
+-------------------------------------------+-------------------+
```

## Decisions and why

### HUD becomes one strip (`components/game/game-hud.tsx`)

- **Why:** the old header carried three farm names, three action counters, a ruleset badge, a fidelity badge, a catalog pin, a world-scope badge, a deadline badge and eight buttons. Everything shouted, so nothing did.
- **What moves in:** farm name, phase-coloured day/phase chip, season/date line, cash, weather summary, round pips.
- **What moves out:** ruleset, difficulty, fidelity, catalog pin, world scope, cache version, horizon, seed visibility, practice/scored flag -> all into a `<details>` "Run details" disclosure inside the HUD. Provenance is still one click away, never on the play surface.
- **Time controls collapse:** one primary `Next phase ->` button plus `Rest...` which opens the existing SleepDialog (it already offers next phase, next day and sleep N days). Four controls become two.
- **Why details instead of a popover/menu:** native disclosure is keyboard- and screen-reader-accessible for free, works without extra state, and cannot get stuck open across re-renders.

### Round pips (`RoundPips` in `game-hud.tsx`)

- **Why:** "10 actions left" is a number; a draining row of dots is a resource you can feel. Pips show `left/max`, turn warning at <= 2, and carry an aria-label so the meaning never depends on colour.

### Farm map is the centre stage (`farm-board.tsx`)

- **Why:** a farming game's core pleasure is watching a place you care about change. The map is the only place that can show the farm itself, so it gets the largest column and the tallest rendering.
- **Changes:**
  - Keep the SVG acre-proportional layout (it is a real information display, not decoration).
  - Give the map an ASCII-style frame and a field-status legend that matches the MUD/terminal direction.
  - Render fallow fields with a furrow pattern instead of a flat grey block, and show crop stage text on tiles that have room.
  - Keep herds, buildings and apiary as terminal-style tiles below the SVG (they carry richer text than the map can).
- **Why ASCII chrome is kept:** the stated art direction is ASCII/MUD/Dwarf-Fortress-like. The terminal frame is identity, not clutter, as long as it is styled deliberately instead of looking like an accident.

### Action dock replaces the action wall (`components/game/action-dock.tsx`)

- Detailed in [03-phase-2-action-economy.md](03-phase-2-action-economy.md).

### Tray is on demand (`components/game/game-tray.tsx`)

- **Why:** the eight-card right rail (HUD, Today, Crew, Work orders, First week, Milestones, Journal, Plan) is the density failure. Only one panel needs to be visible at a time, and the player chooses which.
- **Tabs:** Home (Needs-you queue, cash strip, tips), Journal, Quests (objectives + milestones), Crew (workforce + work orders), Plan.
- **Why tabs, not a slide-over sheet:** a sheet hides the farm behind a modal and needs open/close state plumbing. A tabbed rail keeps the farm visible while the player reads, which matters for cross-referencing a journal line with a field.
- **Default tab:** Home, so the "what needs me" queue is the first thing in the rail.

### Selected entity card stays directly under the map

- **Why:** selection is the map's verb; its consequence must appear adjacent to the selection, not in a distant column.

## What was deliberately not done in phase 1

- No tutorials or unlock gates (phase 3).
- No sound or new juice beyond existing classes (phase 4).
- No illustrated map beyond the SVG floor (phase 5).
- No progression rewards (phase 6).

## Risks

- **Layout regressions on narrow screens:** the tray stacks under the dock below `xl`. Verified by markup structure, not by a browser here; noted as an open item.
- **Metadata discoverability:** moving ruleset/fidelity into details could hide trust-relevant info. Mitigation: the details summary names what it holds ("Run details - scored - standard"), and the fidelity warning banner (when observability is not full) stays visible outside the disclosure.
- **Test surface:** `Hud`, `FarmDesk`, `FarmBoard`, `WorkOrdersDesk`, `JournalPanel` are each rendered directly by tests, so they keep their existing exports and behaviour; only `GameScreen`'s composition changes.
