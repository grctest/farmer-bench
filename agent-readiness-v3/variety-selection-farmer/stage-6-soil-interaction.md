# Stage 6 — Soil interaction

## Intended behavior

`lat.md/enterprise-economics#Varieties and soil grading` names the complete soil stack: `SOIL_CLASS_YIELD_MULT`, `soilClassYieldMultiplier`, `compactionUplift`, `LIME_STALE_SEASONS`, and `stoneDamageProbability`. The persona expects class multipliers, lime staleness, compaction uplift, and stone-damage probability to act on establishment and yield.

## What works now

- Class ceiling is live. `SOIL_CLASS_YIELD_MULT` is built from `catalog/data/realism/grading.json` with hardcoded fallbacks (`src/farmbench/engine/soil-grading.ts:13-62`); `get_soil_report` reported class B → 0.85, and settlement used the same 0.85 (`src/farmbench/engine/crop-completion.ts:427`). The table marks itself `evidenceStatus: 'provisional'`, `review: 'external-review-pending'` (`:64-75`, `:935-945` in the observe tool).
- Compaction uplift is live at settlement. `compactionUplift` (`src/farmbench/engine/soil-grading.ts:93-116`) is called with effect physics or machine-config fallback and folded into field compaction in `src/farmbench/engine/crop-completion.ts:606-630`, and again in tillage completion (`src/farmbench/engine/crop-operations.ts:983`). Traffic-lane confinement halves the uplift.
- Stone effects exist and are priced, but at harvest for stone-sensitive crops: `stoneBruiseDockagePct` (`src/farmbench/engine/soil-grading.ts:125-128`) and `stoneDamageProbability` (`:131-134`) are applied in `src/farmbench/engine/crop-completion.ts:798` and `:1078-1099` for `potato`/`sugar_beet` only.
- `limeStaleStatus` is correctly implemented with a 3-season window and retest verification (`src/farmbench/engine/soil-grading.ts:136-208`, `LIME_STALE_SEASONS = 3` at `:137`) and is shown to the agent in `get_soil_report` (`src/farmbench/tools/registry/observe.ts:946-981`).

## What is broken / missing now

1. **V-10 (Medium): lime staleness never reaches yield.** `grep` shows `limeStaleStatus` has exactly two non-definition references: a re-export in `src/farmbench/engine/soil.ts:1047` and the `get_soil_report` tool at `src/farmbench/tools/registry/observe.ts:963`. No settlement or agronomy caller reads `stale`/`ceilingDragRetained`. A field whose lime went stale 3 seasons ago reports `stale: true, ceilingDragRetained: true` but gets the same `soilClassYieldMultiplier` as a freshly limed field — the documented ceiling drag is advisory only.
2. **V-11 (Medium): stone damage is off-phase and off-crop for this persona.** `stoneDamageProbability` is rolled only inside `if (rockOutcome.damageCostCents > 0 && STONE_SENSITIVE_CROPS.has(crop.id))` at `src/farmbench/engine/crop-completion.ts:1081-1095`, i.e. at *harvest* and only for potato/sugar beet. The prompt's "stone-damage probability on establishment" for row-crop varieties has no implementation. Worse, `stoneLoad` is not in `get_field_status` or `get_soil_report`; the agent sees it only as a non-blocking `stone_load:N:pick_before_lifting` warning while booking `plant_field` (`src/farmbench/tools/registry-work-order-planting.ts:634-637`). At seed 1, `stoneLoad` is absent entirely, so the mechanic is invisible.
3. **V-01 (High, carried from stage 1): compaction is not observable at orientation.** The uplift is applied to state but `get_field_status` omits `compaction`, and the base observation includes it only when the seam exists (`src/farmbench/engine/observe.ts:667-669`); at seed 1 it is undefined. An agent cannot choose a traffic lane or a variety around a compaction it cannot see.

## Exact fixes

- Read `limeStaleStatus` inside `src/farmbench/engine/crop-completion.ts:427` (or inside `soilClassYieldMultiplier` via an optional field argument) and apply `ceilingDragRetained` as the documented class-ceiling drag; add a settlement test that a stale, unretested field yields below an identical fresh field (closes V-10).
- Add an establishment roll using `stoneDamageProbability(field.stoneLoad)` on the `stones.damage` stream in the plant-completion path for stone-sensitive ground (and define a row-crop emergence penalty), and expose `stoneLoad` in `get_field_status`/`get_soil_report` (closes V-11).
- Add `compaction` to the `get_field_status` row (fix for V-01) so the compaction-uplift edge is observable before the order is booked.
