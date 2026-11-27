# Stage 4 — Settings, hygiene and calibration

**Stage verdict: Partially functional.** `milkingsPerDay` is persisted, 2×/3× mastitis rates are live at Night, 3× lifts yield 15%, and withdrawal/SCC/tank gates read persisted treatment and tank state. But the cadence argument is missing from the provider-visible schema, the advertised 2–3 h/40 cows has no enforcement, and there is no parlor calibration seam at all.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Cadence persisted | `milkingsPerDay?: 2 | 3` on herd; `set_milking` writes it | `src/farmbench/engine/state/herd-state.ts:180`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:911-939,1507` | source-verified |
| Yield 2× vs 3× | `frequencyFactor = 1.15` only at 3 | `src/farmbench/engine/dairy-operations.ts:53-65` | source-verified |
| Mastitis .004 / .008 per day | Seeded Night draw on `livestock` stream | `src/farmbench/engine/livestock-tick.ts:689-704` | source-verified |
| Cadence argument in provider schema | `timesPerDay`/`times_per_day` absent from `manage_livestock` key list; present only in broad dispatch set | `src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/input-schema-fallbacks.ts:574-590`; `src/farmbench/tools/registry.ts:221-240` | source-verified (defect MP-07) |
| 2–3 h/40 cows enforced | No hours/capacity field on collect; cadence has no time cost | `src/farmbench/tools/livestock/registry-livestock.ts:664-1002` | source-verified (defect MP-01) |
| Withdrawal from treatment state | `checkLivestockSaleAllowed` / `saleGateForHerd` on real treatment records; collect and sell both gate | `src/farmbench/engine/livestock-health.ts:90-120`; `src/farmbench/engine/livestock-cohorts.ts:1298-1343`; `registry-livestock.ts:787-820`; `registry-livestock-sales.ts:566-587` | source-verified |
| SCC / tank hygiene | SCC > 400 dumped; tank ≤ 4 C passes; warm/full-dump graded at sale | `src/farmbench/engine/dairy-operations.ts:75-98,392-446`; `registry-livestock.ts:821-893`; `registry-livestock-sales.ts:551-608,763-794` | source-verified |
| Parlor calibration seam | `CALIBRATION_KINDS = planter, sprayer, combine, tyres`; intervals 365/180/365/365; `applyCalibrationConsequences` has spray/plant/tyres branches only | `src/farmbench/engine/calibration.ts:35-40,55-63`; `src/farmbench/engine/machinery-system.ts:620-715`; `src/farmbench/tools/registry/machinery-logistics.ts:77-91` | source-verified (defect MP-05) |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock action=set_milking` with `timesPerDay` (2 or 3) is handled but not present in the generated closed provider schema; `manage_livestock action=collect` with `animalIds`, `tankTempC` is present (`src/farmbench/tools/livestock/livestock.ts:12-20`; fallback JSON). `calibrate_equipment` accepts `kind` from `CALIBRATION_KINDS` only (`machinery-logistics.ts:44-91`).
- **Registration / availability predicate.** Single `manage_livestock` registration (`livestock.ts:8-22`), `available: livestock.length > 0`, `prerequisite: 'livestock'`; `calibrate_equipment` once in `machineryToolEntries` (`registry/machinery.ts:841`).
- **Handler.** `setMilkingLivestock` validates 2/3 and stamps `herd.milkingsPerDay` (`registry-livestock-husbandry.ts:900-940`). `collectLivestock` computes eligibility and `milkAndBlock`, then stamps `lastMilkDay`/`lastMilkYear` (`registry-livestock.ts:787-941`).
- **Engine mutation.** Night `advanceLivestock` increments lactation, rolls mastitis at `milkings === 3 ? 0.008 : 0.004`, applies `mastitisSccUplift`, and computes milk product units with the 1.15 factor (`livestock-tick.ts:670-705,1032-1049`; `livestock-tick-helpers.ts:513-539`). No parlor state participates.
- **Scheduler / Night caller.** Mastitis, SCC decay and missed-milking accrual run only at Night (`livestock-tick.ts:681-705`). `applyCalibrationConsequences` runs every machinery tick on active field orders only (`machinery-system.ts:297,620-715`).
- **Persisted state + invariants.** `milkingsPerDay`, `missedMilkings`, `scc`, `mastitis`, `tankTempC`, `lastMilkDay/Year` are herd seams (`herd-state.ts:165-192`); bounded herd values are checked by `assertLivestockState` (`src/farmbench/engine/state/invariants-livestock.ts`).
- **Observation / alert.** `get_herd_status`/`buildObservation` publish SCC, mastitis, tank temperature and care reasons (`src/farmbench/engine/observe.ts:191-201,322-337`); a `CALIBRATION_STATUS` notice is emitted whenever the parlor has any `calibrationDays` seam (`machinery-system.ts:334-353`), but no parlor kind can be calibrated.
- **Ledger / NAV settlement.** A 3× cadence raises saleable milk (and therefore sale cash) through nightly product units; there is no fee, extra labour charge or mastitis-treatment cost booked at the moment of setting 3×. Withdrawal-blocked collect returns before minting any lot (`registry-livestock.ts:793-803`).
- **Exact symbols / evidence class.** All **source-verified**; the schema gap is proven by comparing the emitted schema cache path (`registry.ts:586-615`) with the handler keys, not by a runtime call.
