# Weed-tool ladder and resistance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-03-weed-resistance.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Spraying, mechanical work orders and the same-mode resistance gate exist in the engine, but resistance is never shown to the player, there is no mode history or lock banner, and no ladder table.

## What the prompt asks for

- Make resistance a visible consequence of repeated same-mode spraying, under-dosing and bad tank mixes.
- Show the ladder as a real choice with trade-offs: weeder, hoe, herbicide - cost, hours, fit.
- Warn before a spray that will push resistance, and explain the rotation that avoids it.
- Lock out a mode at the resistance limit, with a path back through other tools.
- Persist resistance across seasons so the long-term cost of shortcuts is visible.
- Provide a Resistance chip, a Resistance card, spray warnings, history and a projection labelled advisory.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resistance chip on field | no | no | no | No resistance projection in `TurnContext.fields`; field tiles show crop/stage/acres (`src/_astro/src/game/view-model.ts:72-88`) |
| Resistance level per mode | no | no | no | `fieldMoaResistance` is computed from completed work orders (`src/farmbench/engine/agronomy.ts:628-739`); never observed |
| Ladder table (cost, hours, resistance effect) | no | no | no | No weed-specific UI; tools are scattered across chores and specialist actions |
| Spray warning before commitment | partial | partial | no | The gate refuses at `>= 0.9` (`src/farmbench/tools/registry/field-work-resistance.ts:27-35`); no warning below the limit |
| Same-mode streak / under-dose / tank-mix chips | no | no | no | Only a post-submit refusal code is visible |
| Lock banner with alternative | no | partial | no | A refusal line appears in the journal; no lock card or path back |
| Resistance history and projection | no | no | no | No history or projection view |
| Certified spray hand explained | partial | partial | no | Worker certifications are listed in the crew panel (`workforce-panel.tsx:82-124`); the spray dialog does not explain the requirement |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Resistance is a hidden number.** The engine tracks per-mode resistance and gates at `0.9` (`field-work-resistance.ts:27-35`), but nothing publishes the level, streak or trend.
- **Warnings arrive after the fact.** There is no pre-spray warning for a same-mode streak, under-dose or tank-mix conflict; the player sees only a failed tool line.
- **No ladder.** The mechanical weeder, row hoe and herbicide are not presented together with cost, hours and resistance effect.
- **No lock banner.** A blocked mode reads as a generic error, not as `This mode is locked for this field this season` with alternatives.
- **No history or projection.** Cross-season persistence is invisible.
- **Dose and tank mix are raw fields.** The spray form exposes schema inputs without label guidance or conflict hints.
- **Certification is not connected.** The crew panel lists certificates, but the spray flow does not say who is certified or offer `Train` / `Assign another worker`.

## Proposed UX

- **Resistance chip** on the field tile: `Resistance: Watch` with a small per-mode bar count.
- **Resistance card** in the field drawer:
  - One row per mode: mode name, level bar with `%`, band (`low`, `watch`, `high`, `locked`), trend arrow and `last used day`.
  - A header sentence: `Repeated Group 2 sprays are pushing resistance - rotate to a different mode or use mechanical control`.
- **Ladder table:** `Mechanical weeder 800¢/ac · 0.4 h · no resistance`, `Row hoe 1,400¢/ac · 0.6 h · no resistance`, `Herbicide 2,800¢/ac · 0.1 h · mode-dependent`, each with stage legality.
- **Spray dialog warnings:** stacked chips `Same mode 3 times in a row`, `Under-dose`, `Tank-mix conflict`, each with a one-sentence explanation and a `Fix` button (`Rotate mode`, `Set label dose`, `Remove one product`).
- **Lock banner:** `Group 2 is locked for this field this season - choose another mode or use mechanical control` with `Choose another mode` and `Use mechanical control`.
- **History:** a stacked bar per season with a table toggle.
- **Projection:** `Advisory projection` label on a per-mode trajectory.
- **Certification row:** `Spray needs a certified spray hand - J. Diaz is certified` or `No certified hand - Train or Assign another worker`.
- **Primary flow:** (1) scout shows the dominant weed; (2) the spray dialog shows the mode and its resistance level; (3) the warning chips appear; (4) the player rotates or changes dose; (5) the preview shows resistance after; (6) the history records the delta.

## Data and server needs

- Project per-mode resistance into `TurnContext.fields`: `mode`, `level`, `band`, `streak`, `lastUsedDay`, `locked`, plus a field-level max.
- Return warnings from the spray booking gate before mutation: `sameModeStreak`, `underDose`, `tankMixConflict`, each with `fix` data.
- Expose the ladder rows with catalog cost/hours and resistance effect.
- Add a resistance history and an advisory projection route (or mark it as a core dependency if not available).
- Project the worker certification requirement and the certified workers for the selected product.
- Return a typed lock refusal (`mode`, `level`, `alternativeModes`, `mechanicalTool`) instead of a bare code.

## Accessibility

- Keyboard path through the ladder, mode list and spray dialog.
- Resistance bands use words, icons and numbers, not only colour.
- Charts have a data-table toggle.
- Cost and hours carry units; figures are tabular.
- Reduced motion: bars update instantly.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can control weeds and see resistance change without reading JSON or a tool name.
- [ ] Each ladder tool shows cost, hours and resistance effect before use.
- [ ] A same-mode streak is warned about before the spray.
- [ ] Under-dosing and tank-mix conflicts are warned about with a fix.
- [ ] A mode at the limit is locked out with an alternative shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled as advisory.
- [ ] A rejected spray changes nothing.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration.
- Mode families and product labels are catalog data.
- Tool economics and stage legality are engine rules.
- The cross-season projection is engine advice.
