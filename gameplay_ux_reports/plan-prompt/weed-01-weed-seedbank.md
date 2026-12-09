# Weed seedbank - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-01-weed-seedbank.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Scouting, spraying and mechanical weed work orders exist, and the field observation already publishes a bounded weed stage, but there is no seedbank meter, control-ladder table, multi-season forecast or weed history.

## What the prompt asks for

- Make the seedbank a visible, bounded soil meter (0-100%) that responds to escapes, control passes and cover.
- Teach the control ladder with real costs and hours: mechanical weeder, row hoe, herbicide.
- Show a multi-season projection clearly labelled as advice, not a guarantee.
- Make cross-season persistence visible: this year's choices change next year's starting pressure.
- Tie scouting to action: the field card says what is happening and offers the next tool.
- Provide a Weed card, a ladder table, a pass preview, a forecast panel, history and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed chip / seedbank meter on field | no | no | no | Field tiles keep crop/stage/acres only (`src/_astro/src/game/view-model.ts:72-88`); the observation publishes `weedStage` and a bounded `weedPressure` (`src/farmbench/engine/observe-views.ts:2155-2174`) |
| Scout the field | partial | partial | no | `Scout a field` is a Guided chore (`src/_astro/src/game/action-catalog.ts:83-90`) |
| Mechanical weeder / row hoe | partial | partial | no | Work-order tools are specialist actions in More tools; `start_work_order` is a chore (`action-catalog.ts:53-62`) |
| Spray herbicide | partial | partial | no | `Spray a field` (`action-catalog.ts:72-81`) with product and machine inputs |
| Ladder table with cost, hours, fit | no | no | no | No weed-specific UI; costs appear only in tool results |
| Pass preview (cost, hours, seedbank before -> after) | no | partial | no | `field_work` accepts dry-run (`src/farmbench/tools/registry.ts:218-230`), but the preview is generic (`preview-results.tsx:12-58`) |
| Multi-season forecast | no | no | no | No projection exists in the client |
| Cross-season carryover | no | no | no | Seedbank persists in state but is not shown at season start |
| History of passes and seedbank | no | no | no | Records is a flat id list (`records-dialog.tsx:76-105`); journal is browser-local (`language.ts:132-153`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The seedbank is hidden.** The observation deliberately publishes only a stage band (`small`, `medium`, `large`) and pressure (`0.25`, `0.6`, `0.9`) rather than the raw seedbank (`observe-views.ts:2155-2174`); no component reads even that band.
- **No ladder.** Mechanical weeder, row hoe and herbicide are scattered across the chore grid and specialist tools with no shared table showing cost per acre, hours and fit.
- **No fit notes.** The UI never explains that the mechanical weeder suits small weeds, the hoe needs a row crop, or the herbicide needs a label check.
- **No forecast.** The engine's seedbank projection is not exposed, and there is no advice-labelled panel.
- **No cross-season view.** A new season opens with no "last year left you at high pressure" line.
- **Escapes are silent.** A Night seedbank increase is only a number inside state; no journal line or field chip reports it.
- **No weed history.** The player cannot review passes, costs and seedbank over time.
- **No cover chip.** Cover crop state (`coverMix` in the observation, `observe-views.ts:2046-2060`) is not shown on the field.

## Proposed UX

- **Weed card** in the field drawer, opened from a `Weeds: Medium` chip on the field tile:
  - Header: seedbank meter with `%` and a band word (`low`, `moderate`, `high`, `severe`), escaped weeds, dominant species, a cover chip and a resistance chip.
  - A one-line status: `Weeds are escaping - mechanical control works best before they set seed`.
- **Control ladder table:** rows for `Mechanical weeder`, `Row hoe`, `Herbicide`, each with `cost/acre`, `hours/acre`, a fit note, and an availability reason when disabled (`Needs a row crop`, `Requires a sprayer`).
- **Pass preview sheet:** field, acres, cost, hours, `Seedbank 46% -> 31% (estimate)`, label note if herbicide, and who will do the work.
- **Forecast panel:** a 3-season line chart with a table toggle, headed `Forecast - advice only, not a commitment`, and the assumptions in one sentence.
- **History list:** `Day · tool · cost · seedbank after`, filterable by season.
- **Escapes notice:** at Night, a journal/inbox line `Weeds escaped in Field 2: seedbank +6%` with the next tool.
- **Empty state:** `No weeds recorded yet. Scout the field to see the seedbank.`
- **Primary flow:** (1) the field chip reads `Weeds: Medium`; (2) the player opens the card and sees the meter; (3) the ladder shows the cheapest fit; (4) the preview shows cost and the expected drop; (5) confirm; (6) the meter falls and the pass is added to history; (7) the forecast shows next season's trajectory.

## Data and server needs

- Add a bounded weed block to `TurnContext.fields`: `weedStage`, `weedPressure`, `seedbankBandPct` (a band, never the raw hidden value), `dominantSpecies`, `escapedWeeds`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `resistanceLevel`, `coverCrop` and `weedControlNextTool`.
- Return a typed preview for weeding passes: `costCents`, `hours`, `seedbankBeforePct`, `seedbankAfterPct`, `machineId`, `workerIds` and label notes.
- Expose the engine's multi-season projection through a read-only route with an explicit `advisory: true` marker.
- Add a weed history to `EntityRecordView.detail` or a dedicated view (`records.ts:45-62`).
- Emit a journal/inbox notice for Night seedbank changes with the delta and the field.

## Accessibility

- Keyboard path field card -> Weed card -> ladder row -> preview -> confirm.
- Seedbank bands use words and icons as well as colour; the meter is also a number.
- The forecast chart has a data-table toggle.
- Cost and hours carry units; figures are tabular.
- Reduced motion: the meter jumps to its new value.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout and reduce the seedbank without reading JSON or a tool name.
- [ ] The seedbank, escapes and cover state are visible on the field card.
- [ ] Each ladder tool shows cost, hours and when it is a good fit.
- [ ] The forecast is clearly labelled as advice and never looks like a settled result.
- [ ] A pass shows its cost and expected change before confirmation.
- [ ] Escapes raising the seedbank are reported, not hidden.
- [ ] Cross-season carryover is visible at the start of the next season.
- [ ] A rejected tool explains why and offers a valid alternative.

## Core dependencies (out of scope)

- Seedbank growth, control and cover coefficients are engine calibration.
- Tool economics and stage legality are engine and catalog rules.
- The multi-season projection is engine advice; the UI renders it as a forecast.
- Resistance feedback from sprays is engine state.
