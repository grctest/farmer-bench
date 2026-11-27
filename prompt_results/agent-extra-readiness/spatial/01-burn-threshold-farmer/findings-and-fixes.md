# Findings and fixes — per-cell burn-threshold farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are in [`evidence/`](evidence/) and summarized in [README.md](README.md).

---

## F1 — Critical: live grid per-cell N burn uses 2.5×/0.2 instead of the legacy 1.4×/0.25

**File/symbol:** `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:151-165` — `if (ratio > 2.5) burnN = Math.max(0.3, 1-(ratio-2.5)*0.2)`; P/K `> 10`, floor `0.7`, slope `0.05`. Contrast `src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER:76` (1.4), `#N_BURN_SLOPE:80` (0.25), consumed by `#burnFactorsForSoil:244-291`.

**Live-caller chain:** `nutrientCellTick` ← `src/farmbench/engine/spatial/grid-tick.ts:463` (`updateDirtyChunks`) ← `#applyGridTickToState:673` ← `src/farmbench/engine/agronomy.ts:1448` (Agronomy slot) ← `src/farmbench/engine/tick.ts#runTick` (1460-tick season). Legacy path: `burnFactorsForSoil` ← `src/farmbench/engine/crop-nutrients.ts:257` ← `#applyCropNutrientUptake` ← agronomy yield.

**`--seed 1` probe:** `evidence/probe-thresholds.json` — N ratio 1.6: scalar 0.95 / grid 1.0; 2.5: 0.725 / 1.0; 3.0: 0.60 / 0.90; 5.0: 0.30 / 0.50.

**Impact:** the exact guarantee under audit is false. A half-field over-rate pass at 1.6–2.5× total N burns in `standard` and produces no burn in `realism_v1`, so the two rulesets disagree on the same physics (`README.md#Rulesets`, `lat.md/spatial-internals.md#Cell kernels:11`).

**Fix:** import `N_BURN_RATIO_TRIGGER`, `N_BURN_SLOPE`, `N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER`, `PK_BURN_FLOOR`, `PK_BURN_SLOPE` into `kernels.ts` and replace the literals at `:151-165`; add a regression test comparing `nutrientCellTick().burnFactorN` to `burnFactorsForSoil().burnFactor` across ratios 1.0–5.0.

---

## F2 — Critical: grid is reallocated nearly every tick; per-cell truth never persists

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-348` — `estCellsFor` (`:301-303`) computes `Math.floor(base1mCells/(cellM*cellM))` = `floor(200*809/100) = 1618`, while `allocFieldGrid` allocates `ceil(200/10)*ceil(809/10) = 1620`; the identity guard at `:315-320` therefore never matches and the function reallocates + `seedSoils` (`:326`) + `dirty.markAll()`.

**Live-caller chain:** `ensureFieldGrid` ← `applyGridTickToState:693` ← agronomy slot ← `runTick` (every tick).

**`--seed 1` probe:** `evidence/probe-grid-identity.json` — field 200×809 m, `cellM: 10`, `cells: 1620`; consecutive ticks `sameObject: false`, checksums `a9778d2b → 6cbbcd18 → d632f131 → 554932b1`, cell-0 N reset from `101.66 → 105.47 → 112.47` tracking the field scalar.

**Impact:** any per-cell burn/damage is wiped before Night close; `lat.md/spatial-realism.md#Grid truth`'s "dirty chunks" persistence is not realized.

**Fix:** compute `estCellsFor` with the same `ceil(w/cellM)*ceil(h/cellM)` formula as `allocFieldGrid` (or store actual `grid.cols*grid.rows` on `GridFieldEntry` and compare that); add a test asserting `gridEntryFor()` object identity, stable checksum and a manually dirty cell surviving to Night close across ticks.

---

## F3 — Critical: work-order applications never reach the cell burn kernel; the documented bridge has no production caller

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell:304-420` and `#qDayForCell:1113-1139` — no production callers (tests only). `applyFertilizerToZones:488-541` mutates `plot.soil` → `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots:495-535` → `field.zoneSoils[zoneId]`; `zoneSoils` has no production reader except `#toZonePlots:474`. Grid cells read `layers.nitrogenKgHa` at `src/farmbench/engine/spatial/grid-tick.ts:465`, written only at alloc (`src/farmbench/engine/spatial/layers.ts:109,137` via `grid-tick.ts:326`).

**Live-caller chain:** tools `fertilise_field`/`spray_field`/`start_work_order` → `scheduler/index.ts` on `ZONE_COMPLETE` → `crop-zone-commit.ts#applyZoneDECommit:352,381` → `zoneSoils`. Chain stops there: no edge to `grid-tick.ts:465` burn evaluation.

**`--seed 1` probe:** `evidence/probe-apply.json` — `fertilise_field` never completes (earlier run `INSUFFICIENT_INVENTORY`; final captured run `orderInput: ok` then `PHASE_NOT_ALLOWED`); `zoneSoilN` 95 → 95, `applicationLogs: 0`, grid N mean change tracks scalar drift only; `qDay: 1` throughout.

**Impact:** the per-cell burn is not tool-driven. `lat.md/spatial-internals.md#Cell nutrient and spray health:45` and `lat.md/engine-support.md#Zone commits and spatial health:57` describe a live mechanic that is only asserted in `tests/unit/engine/spatial-nutrients-spray-health.test.ts:104-131`.

**Fix:** in `writeZonePlots`/`applyGridTickToState`, map covered `zoneSoils` N/P/K into the corresponding grid cells via `zoneStripsForField` and mark chunks dirty; call `applyCropNutrientUptakeToCell` (or a shared `burnFactorsForSoil`) at Night close so burn flows from the application; add a tool-driven integration test asserting covered cell N and qDay change.

---

## F4 — High: `workedFraction` is `void`-discarded; `qDayRollup` mean-dilutes partial coverage

**File/symbol:** `src/farmbench/engine/spatial/coverage.ts#workedFraction:92-99` called at `src/farmbench/engine/scheduler/work-orders.ts:876-877`: `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;`. `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` averages all cells in `cellsByZone` with no coverage weight; `grid-tick.ts:643-651` feeds it every strip cell.

**Live-caller chain:** `rasterizeOrderCoverage` → `work-orders.ts:865-878` (mask computed, discarded) and `closeNightChunks:652` → `qDayRollup`; the two chains never join.

**`--seed 1` probe:** `evidence/probe-thresholds.json` field `qDayRollupHalfField` — cells `[0.3, 1]` → zone mean **0.65** vs worked-only **0.30**, dilution **0.35**.

**Impact:** exactly the "mean-dilute partial coverage" failure the lens targets; `lat.md/spatial-internals.md#Coverage masks:41` ("measures worked area for roll-ups") is untrue.

**Fix:** assert `impliedAcres` against `doneAcres` (or remove the dead call and fix the doc), pass the worked mask into `applyGridTickToState`, and extend `qDayRollup` with a `workedMask` so only worked cells enter the burn mean.

---

## F5 — High: `qDayRollup` output is test-only observable; burn/spray damage never reaches quality, yield or NAV

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:652-663` returns `fieldQDay`/`qDayByZone`; `applyGridTickToState:825` stores them in module-local `lastStats`, exposed only by `#lastGridTickStats:166`. Repo-wide grep: only `tests/unit/engine/grid-tick-wiring.test.ts` and `tests/unit/engine/realism-materialization.test.ts` call it. `applyGridTickToState:827` returns `{...state, notices}` — no quality in state. Zone `sprayDamage` (written at `spatial-nutrients-spray-health.ts:824` → `crop-zone-commit.ts:487-513`) is never read by `src/farmbench/engine/crop-zones.ts` (see `#advanceZoneTick:545-566`); only legacy `field.sprayDamage` is debited at `src/farmbench/engine/agronomy.ts:1111`. Grid physical quality is hail-only (`grid-tick.ts:497-505`), and `kernels.ts#sprayDepositCell:200-206` has no caller.

**`--seed 1` probe:** `evidence/probe-apply.json` — control and fertilize runs both `qDay: 1` before and after 48 ticks; `evidence/probe-orientation.json` — no qDay/sprayDamage in observation tools.

**Impact:** the rollup is computation without consequence; burned or spray-damaged cells cannot change settlement.

**Fix:** write Night-close quality into `FarmState` and multiply it into agronomy yield; fold zone sprayDamage into `advanceZoneTick`'s `physicalQuality`; call `sprayDepositCell` in `updateDirtyChunks`; expose quality in observation and add a seeded NAV-debit test.

---

## F6 — Medium: threshold table is a parallel, unpublished record rather than the live authority

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable:107-182` — production callers: none; only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:84,482`. The live authority for magnitudes is the exported constants + `burnFactorsForSoil`/`sprayDamageForDeposit`, imported by `crop-nutrients.ts:22,257` and `crop-operations.ts:48-50,713`.

**`--seed 1` probe:** `evidence/probe-thresholds.json` `table`/`constants` — rows correctly render 1.4/0.3/0.25, 10/0.7/0.05, 1.5/0.4/0.5, but no dispatcher tool exposes them (stage 1).

**Impact:** an agent cannot discover the triggers it is meant to respect, and the table gives false confidence that one authority governs both paths (it does not — F1).

**Fix:** derive all burn/spray implementations from one exported spec object that this table renders; expose the table via `get_spatial_thresholds`; add a guard test tying table, constants and kernel curves.

---

## F7 — Medium: no per-cell nutrient/spray/burn/qDay state in the observation surface

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:419-456` returns only `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`; `src/farmbench/engine/observe.ts#buildObservation` has no spatial health field. `get_zone_status` is not registered (`get_zone_detail` at `observability.ts:293` is).

**`--seed 1` probe:** `evidence/probe-orientation.json` — `mentionsNutrient` (per-cell) false, `mentionsSprayDamage` false, `mentionsQDay` false in both rulesets; `get_zone_status` → `UNKNOWN_TOOL`; `cellM` appears only in realism `get_grid_status`.

**Impact:** an agent cannot watch for burn/spray-damage flags as the persona requires.

**Fix:** add per-zone nutrient/burn/qDay fields to `liveGridSummary` and `buildObservation`; register `get_spatial_health` and a `get_zone_status` alias.

---

## F8 — Medium: realism-only limitation absent from standard-facing tool docs

**File/symbol:** `lat.md/tool-catalog.md#Field and animals:13-17`, `lat.md/tool-domains.md#Work-order tools:25-29`, `lat.md/spatial-internals.md#Coverage masks:41` — none states that per-cell burn thresholds/zone overloads require `realism_v1`; `README.md#Development:37-46` omits the realism flags. Gating itself is correct (`src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-223`, `src/farmbench/engine/systems.ts:78`).

**`--seed 1` probe:** `evidence/probe-orientation.json` — standard `fieldGrid: null`, `zones: 0`; realism `cellM: 1`, `zones: 1`; both seasons complete.

**Impact:** a standard-mode agent is promised a per-cell guarantee the tools do not provide.

**Fix:** add "realism_v1 only" caveats to tool docs and tool descriptions; document the realism CLI flags; report `rulesetId` in observation.

---

## F9 — Low: dead grid spray kernel

**File/symbol:** `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200-207` — no callers anywhere. The live spray burn is the legacy scalar `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit:630-654` via `src/farmbench/engine/crop-operations.ts:713`.

**`--seed 1` probe:** `evidence/probe-thresholds.json` `spray` — at 2× label, legacy 0.2 and `sprayDepositCell` 0.2 agree numerically, but the latter is never invoked; `grid-tick.ts:502` debits physical quality for hail only.

**Fix:** wire `sprayDepositCell` into `updateDirtyChunks` (F5 fix) or delete it and update `lat.md/spatial-internals.md#Cell kernels`.

---

## F10 — Low: `applyManureToZones` has no production caller; grazing builds its input only

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones:953-1062`; `src/farmbench/engine/grazing.ts#penManureZoneSpread:547-...` constructs `spreadInput` "built exactly to the frozen signature" but never calls it; only `tests/unit/engine/housing-grazing.test.ts:246` and `tests/unit/engine/spatial-nutrients-spray-health.test.ts:327,354` call it.

**Fix:** call `applyManureToZones(..., plan.spreadInput)` from the grazing/manure settlement path, or remove the seam and update `lat.md/environmental-systems.md#Manure application`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Live grid burn uses 2.5×/0.2, not legacy 1.4×/0.25 (1.6×: 1.00 vs 0.95) |
| F2 | Critical | `ensureFieldGrid` cell-count mismatch reallocates the grid each tick, erasing per-cell state |
| F3 | Critical | Work-order fertilizer lands in `zoneSoils`, never in grid cells; documented burn bridge is test-only |
| F4 | High | `workedFraction` is `void`-discarded; `qDayRollup([0.3,1])` = 0.65 (0.35 dilution) |
| F5 | High | qDay rollup only observable from tests; burn/spray damage never changes quality/yield/NAV |
| F6 | Medium | Threshold table has no production caller; not the live authority and invisible to agents |
| F7 | Medium | No per-cell nutrient/spray/burn/qDay in observation; `get_zone_status` is unknown |
| F8 | Medium | Realism-only scope missing from standard-facing tool docs and CLI quick-start |
| F9 | Low | `sprayDepositCell` dead; grid physical quality is hail-only |
| F10 | Low | `applyManureToZones` has no production caller |

**Blockers to the guarantee:** F1–F3 (thresholds wrong, state ephemeral, applications disconnected). Even after those, F4–F5 must be fixed before a burned cell can change a decision, and F6–F8 before an agent can see or discover the mechanic.
