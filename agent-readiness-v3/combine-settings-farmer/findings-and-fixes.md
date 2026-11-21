# Findings and fixes — combine-settings farmer (v3)

All findings are **NEW** for this scenario: there is no `agent-readiness/combine-settings-farmer/` (v1) or v2 folder, so nothing is carried over or copied. Each finding was re-derived from the current tree and seed-1 dispatcher probes. Post-v2 remediation is visible in the current code (combine settings and moisture loss now reach settlement, notices are deduplicated, work orders bind/queue, `dry_run` is gated), but two documented persona levers remain hollow.

## Severity-ranked findings

### N-01 — Wrong header is a hard rejection, not a priced loss (High, NEW)

The `headerMismatchOutcome` 18% field loss + 5% dockage (`src/farmbench/engine/harvest.ts:228-259`) never reaches settlement. Its only callers return the figures inside an `IMPLEMENT_INCOMPATIBLE` rejection at `src/farmbench/tools/registry-work-order-harvest.ts:126-137` and `src/farmbench/tools/registry-work-order-activation.ts:598-622`. No work order/lot is created, so no loss applies. Probe: `grain_header_20ft` on corn → `IMPLEMENT_INCOMPATIBLE` with `mismatchLossPct: 18`, zero bushels, zero lot.

**Fix:** Choose one semantic. To implement the documented loss: stop rejecting on mismatch at creation/activation; stamp `headerMismatch: true` on `harvest_crop` `effectData`; in `applyHarvestCompletion` (`src/farmbench/engine/crop-completion.ts:847-1018`) multiply lot quantity by `1 - headerMismatchOutcome(false, price).lossPct/100` and apply its dockage to grade/value; keep a hard gate only for *unknown* header ids. To keep the gate: delete the dead loss pricing and correct `lat.md/crop-operations#Crop operations#Harvest losses and field history`.

### N-02 — Rock avoidance is inert for grain (High, NEW)

`rockIngestionOutcome` (`src/farmbench/engine/harvest.ts:261-289`) is invoked at `src/farmbench/engine/crop-completion.ts:874-878`, but: (a) `downtimeDays` is only written to `harvestReport.rockIngestionDowntimeDays` (`:1014-1016`), no machine/order state changes; (b) `damageCostCents: 25_000` is only a `> 0` gate, and the posted bill is `8_500 × stoneLoad` behind `stoneDamageProbability` (`:1081-1110`, `src/farmbench/engine/soil-grading.ts:131-133`) restricted to `STONE_SENSITIVE_CROPS = {potato, sugar_beet}` (`soil-grading.ts:119-122`); (c) `stoneLoad` is not published by `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-192`) and only appears in a planting warning (`registry-work-order-planting.ts:634-637`); (d) no tool sets `rockTrapEngaged` or `machine.rockTrap.engaged` — `harvest_field` does not accept it and `configure_machine` (`registry/machinery-configure.ts:19-28`) does not write it, despite `scheduler/work-orders.ts:132` and `land-state.ts:61` supporting the seam.

**Fix:** Post `rockOutcome.damageCostCents` (calibrated per stone) for all crops when `rockPresent && !trapEngaged` (remove the `STONE_SENSITIVE_CROPS` gate at `crop-completion.ts:1081`); apply `downtimeDays` to the machine's `readyTick` and pause the order instead of only reporting it; add `stoneLoad` to `get_field_status` and a `rockTrapEngaged` argument to `harvest_field` plus a `configure_machine` trap action.

### N-03 — Orientation hides the tuned settings and rock presence (Medium, NEW)

`get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:185-211`) omits `combineSettings` and `rockTrap`; `get_field_status` (`observability.ts:158-192`) omits `stoneLoad` and an estimated harvest moisture/test weight. The agent cannot read back its tune or see rock risk at harvest.

**Fix:** Extend both projections with the missing fields; reuse `estimateFieldHarvestMoisture*` (`harvest-moisture.ts:24,130`) for a forecast.

### N-04 — Work windows are opt-in, advisory, and mis-seeded (Medium, NEW)

`manage_work_windows` must be explicitly enabled (`src/farmbench/tools/registry/work-windows.ts:22-61`); without the seam, `assessWorkWindow` (`work-windows.ts:101-137`) returns neutral `open`. No harvest code consults it — a `closed` harvest window (probe: `smoke:60`) did not stop harvest completion. `enableWorkWindows` seeds flags with hardcoded `'farmbench'` (`work-windows.ts:69-83`, line 77) while the Night pass uses the run seed (`:87-98`).

**Fix:** Gate `harvest_field` on `assessWorkWindow(...).harvest.status` (return `WORK_WINDOW_CLOSED` with reasons), or auto-enable the seam and document it as advisory; pass the run seed into `enableWorkWindows`.

### N-05 — Calibrated shatter rule has no live caller (Medium, NEW)

`soybeanShatterBushelsPerAcre` (`src/farmbench/engine/calibrated-weather.ts:414`, re-exported `harvest-moisture.ts:7`) and `shatterLossFactor` (`timing-curves.ts:478`) are not called in production. Live over-dry loss is the generic `dryPenalty` in `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:248-249`) using `DRY_SHATTER_MOISTURE_PCT = 12` (`crop-completion.ts:94`), so the documented 0.5 bu/ac shatter rule does not reach yield.

**Fix:** Wire the shatter helper into `applyHarvestCompletion` for soybean (`crop-completion.ts:738-754`) as a bu/ac-to-yield-factor conversion, or delete the dead helpers and update `lat.md/crop-operations` / `lat.md/crops`.

### N-06 — Duplicate/dormant combine-loss and unsettable machine settings (Low, NEW)

The machine-level `combineSettings` seam (`src/farmbench/engine/state/land-state.ts:59`) has no setter tool; settings exist only per harvest order. `machinery-system.ts#applyCombineLoss` (`:607-688`, call `:209`) is a second haircut on the same `L-{order.id}` lot using `combineRotorLossPct`/`crackedGrainDockPct` (`machinery.ts:674-719`), with different constants from `harvest.ts#combineLossFromSettings` (`:154-204`). Seed-1 probes produced identical results with/without calibration and no `COMBINE_SETTINGS_LOSS` notice, so the second path did not fire; it is a duplication hazard if it ever does.

**Fix:** Keep one canonical loss model (delete `applyCombineLoss` + the `machinery.ts` helpers, or route `crop-completion.ts:847-870` through them). Add a `configure_machine` action to set `combineSettings` once and have `harvest_field` default to it.

### N-07 — `coldStartFailureRisk` is unused (Low, NEW)

`src/farmbench/engine/machinery.ts:642-648` has no production caller; the live cold-start effect is `COLD_START_UPSET_PCT` added to breakdown probability in `machinery-system.ts:121-129`. Functional behaviour is intact.

**Fix:** Route `machinery-system.ts:127` through `coldStartFailureRisk` so the documented helper is authoritative, or remove the helper.

### N-08 — No profitable season (High, still-open / external data)

Tuning moved one lot's value ~8% (814 bu/374,440c vs. 750 bu/345,000c) but cannot offset fixed obligations. The reference year is unprofitable across fixed seeds; `lat.md/validity-evidence#Baselines` and `lat.md/agent-readiness` list profitability floors and fixed-cost/yield calibration as requiring external economic data. Not locally fixable with an arbitrary constant.

**Fix:** Supply external NASS/FINBIN fixed-cost and yield calibration, then enable a `reference:year` profitability gate.

### N-09 — Verified working behaviour (Info, n-a)

Probe-confirmed on seed 1: orientation tools return real state; `calibrate_equipment` mutates `calibrationDays`; `plant_field`/`harvest_field` bind and settle work orders; combine settings and moisture loss change lot quantity/grade/value; skill multiplies settled value; `harvestReport` carries loss fields; 1460-tick clock and NAV scoring advance cleanly. No run-terminating defect in the harvest-loss path.

## Status of prior findings

Not applicable: no v1 or v2 folder exists for `combine-settings-farmer`, so there are no earlier findings to re-check. Post-v2 remediation that this audit re-verified as landed in the current tree (not attributed to a prior finding of this scenario): loss outcomes reaching settlement, deduplicated notices, work-order machine/operator binding, gated `dry_run`, and graded-lot sale paths.

## NEW findings introduced by this audit

N-01 through N-07 and N-09 are new; N-08 is a standing cross-persona gap (external data) confirmed again here. The two materially new persona-level conclusions are that header mismatch and rock avoidance — two of the four levers the persona is built around — are not functional loss mechanics in the current tree, even though combine settings and moisture timing are.
