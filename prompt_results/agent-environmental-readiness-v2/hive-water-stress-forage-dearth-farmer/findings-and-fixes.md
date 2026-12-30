# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md`.

Evidence classes: `source-verified` (file/symbol inspected), `runtime-probed`
(fixed seed `1`, engine and dispatcher, no live model provider),
`doc-derived`.

## Verdict summary

**Resolved 2026-12-30 — all reporting findings below are implemented and
verified** (see the Implementation status table at the end). The water-stress
loop is live, consequential and now profitable: the haul cost sits below the
avoided honey and colony-value loss, dehydration health loss is no longer
masked by daily recovery, `forageIndex` matches its drought gate breakdown,
`get_apiary_quality` publishes the water action, the draw responds to
population/heat/drought, and the high-drought desiccation gate no longer
zeroes nectar. The audit text below records the pre-fix state that motivated
each change.

Pre-fix summary (retained for traceability): the water-stress loop was live
and reachable end to end, but it was not a profitable loop: the haul cost
more than the honey it saved in the fixed seed, the colony-health debit was
masked by the daily health recovery, and the observation's `forageIndex`
omitted the drought term that settlement applied. The previously reported
gaps (reserve consumption, stress factor, enabling water action,
`waterStressed` publishing, dearth response to drought,
`colonyWaterHaulCostCents`/`WATER_HAUL_CENTS_PER_L`/`DROUGHT_DEARTH_SEVERITY`)
were confirmed resolved before this pass.

## Severity-ranked findings

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| H-01 | Medium-High | **Water draw is a flat constant.** `COLONY_WATER_L_PER_TICK = 1` in `src/farmbench/engine/bees.ts` ignores colony population, `tMaxC` and `droughtSeverity`, and `observe-views.ts` publishes `waterDrawLPerDay = 1 × PHASES_PER_DAY`. | `source-verified`: `consumeColonyWater` and the `createApiarySystem` call site (bees.ts 1398) take only `colony`. `runtime-probed`: a 20,000-bee colony draws 1 L/tick in every season/heat/drought. | Take `population`, resolved `tMaxC` and `droughtSeverity` into a published helper (e.g. `colonyWaterDrawLPerTick`) used by both `consumeColonyWater` and the observation; clamp to a sensible band. |
| M-01 | Medium-High | **Near-full tanks are overbilled.** `manageBeesWater` charges `colonyWaterHaulCostCents(quantityL)` on the requested litres then clamps `newWater = min(300, current + quantityL)`. | `source-verified`: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` lines 476 and 528. `runtime-probed`: `waterL 290 + quantityL 50` → 100¢ charged, 10 L accepted. | Charge `colonyWaterHaulCostCents(Math.min(quantityL, maxWaterL - current))` or reject with `CAPACITY_EXCEEDED`; return the accepted litres in `data`. |
| M-02 | Medium | **Published `forageIndex` ignores drought desiccation.** `settlementForageIndex` only applies `droughtSeverity` when `droughtActive === true`; `apiaryObservationProjection` and the `observe-views.ts` apiary block pass `{ droughtSeverity }` without `droughtActive`. Settlement (`bees.ts:1387`) passes `droughtActive: true`. | `runtime-probed` (day 230, medium drought): `get_observation`/`inspect` `forageIndex 0.904` with `forageGates.drought 0.125` (gate product 0.113); `source-verified`: apiary-quality.ts 1407–1422 and observe-views.ts 6797–6806. | Pass `droughtActive: true` with the severity in both call sites, or make `settlementForageIndex` apply `droughtSeverity` whenever > 0. |
| M-03 | Medium | **Water health loss is masked.** `updateColony` grants `+1` health/tick while mite load ≤ `MITE_HEALTH_DEBIT_THRESHOLD`, applied before the `-0.5`/tick water debit, so a healthy colony gains `+0.5`/tick while dry. | `source-verified`: bees.ts 428–456 and 1449–1453. `runtime-probed`: 12-tick dry 88 vs watered 92 (both rising from 80); 60-day dry 99.5 vs watered 100. | Gate the `+1` recovery on `!water.stressed` (and on dearth grace), or move the water health term inside `updateColony` so the net transition is one function. |
| M-04 | Medium | **`get_apiary_quality` never publishes the water enabling tool.** `apiaryQuality` sets `enablingTool` only for a ready split gate; a `waterStressed` colony returns `null`. | `source-verified`: `src/farmbench/tools/registry/foundation.ts` 946. `runtime-probed`: exhausted colony → `get_observation` `enablingTool: 'manage_bees action=water'`, `get_apiary_quality` `enablingTool: null`. | Set `enablingTool: water.waterStressed ? 'manage_bees action=water' : gate.ready && splitReference.ok ? 'manage_bees action=split' : null`. |
| M-05 | Medium | **Watering is uneconomic at current calibration.** 300 L (600¢) bought +0.408 kg honey (≈449¢) and +99¢ colony value over 60 drought days, NAV −501¢; harvesting the 1 lb lot charges 2,168¢ labour against 500¢ value. | `runtime-probed`: `probes/probe-profit.seed1.out`; `source-verified`: `WATER_HAUL_CENTS_PER_L = 2`, `apiaryExtractionLabour` in `src/farmbench/engine/apiary-quality.ts`. | Re-price `WATER_HAUL_CENTS_PER_L` or the stress strength so the avoided nectar loss exceeds the haul, and allow sub-pound honey lots. |
| M-06 | Medium | **High drought zeroes nectar entirely.** `droughtDesiccationFactor` returns `max(0, 1 - 1.25 × severity)`; at `high` (severity 1.0) the gate is 0, so honey is 0 in both dry and watered worlds and the water nectar factor cannot show. | `source-verified`: `src/farmbench/engine/apiary-quality.ts#droughtDesiccationFactor`; `runtime-probed`: severity 1.0 `forageIndex 0.000` on days 100–109. | Floor the desiccation factor (e.g. 0.1) or let hydration partly offset it in the apiary tick. |
| L-01 | Low | **`inspect` never shows the dearth floor.** `apiaryObservationProjection` calls `forageGateFactors({ ..., blooming: true })`, so `forageGates.bloom` is always 1 there (0.3 only in `get_observation`). | `source-verified`: apiary-quality.ts 1416; `runtime-probed`: inspect `forageGates.bloom 1` on day 1 and day 230. | Pass `blooming: bloomActive` into the gate builder. |
| L-02 | Low | **Fresh colony `waterL` is implicit.** `establish` creates a colony without `waterL`; the 4 L default only appears in reads, and the field is persisted after the first tick. | `source-verified`: `registry-livestock-bees.ts` establish path; `runtime-probed`: state `waterL undefined`, observation `4`. | Seed `waterL: COLONY_WATER_DEFAULT_L` on establish. |
| L-03 | Low | **Stress lags tank depletion.** `consumeColonyWater` marks `stressed = drawn < COLONY_WATER_L_PER_TICK`; the tick that spends the last litre (1 → 0) is unstressed and `colonyWaterObservation` reports `waterStressed false` at 1 L. | `source-verified`: bees.ts 133–156; `runtime-probed`: pure helper reserve 1 → `stressed false`. | Derive `stressed` from the post-draw reserve, and use the same predicate for observation. |
| L-04 | Low | **No natural water refill and no documented cap.** `waterL` only rises via `manage_bees action=water`; the 300 L cap is absent from the tool description. | `source-verified`: `rg waterL` finds no rain/pond writer; `apiary.ts` description only names `water`. | State the cap and no-refill rule in the `manage_bees` description (or add a rain refill). |
| L-05 | Low | **Traceability blocks honey sale.** After a successful harvest, `sell_product` on the lot returns `TRACEABILITY_INCOMPLETE` until a chain audit is recorded, an unadvertised extra step. | `runtime-probed`: `probes/probe-profit.seed1.out` (`sale.code TRACEABILITY_INCOMPLETE`, enabling tool `manage_livestock action:inspect`). | Return the enabling tool on the harvest response or auto-record the audit for honey lots. |

## Existing regression coverage (do not lose)

- `tests/unit/w3-apiary.test.ts` — `consumeColonyWater` and
  `colonyWaterHaulCostCents` bounds.
- `tests/unit/engine/bees.test.ts` — water constants, haul cost cap, stressed
  colony tick.
- `tests/unit/engine/bees-w7-environmental.test.ts` — projected water stress
  and watered recovery.
- `tests/unit/engine/apiary-calibrated-forage.test.ts` — dry vs watered
  `waterStressed`.
- `tests/unit/p2-environmental-observability.test.ts` — `waterStressed` in the
  published observation.
- `tests/unit/agent-readiness-v2-crossfile.test.ts` — observation water state.

## Suggested new tests

- Dispatcher: `get_apiary_quality` on a stressed colony returns
  `enablingTool: 'manage_bees action=water'`.
- Dispatcher: `manage_bees water` at 290 L + 50 L charges only 10 L (or
  refuses), never 100¢ for 40 L discarded.
- Engine: a medium-drought day keeps `forageIndex` equal to the product of its
  published `forageGates`.
- Engine: a water-stressed colony at health 90 does not finish the tick at
  health > 90 (net-negative health under stress).
- Seed probe: a 365-day dry-only apiary cannot produce a positive NAV delta
  from watering at the current 2 ¢/L price.

## Notes

- Prior report contents were replaced; this run re-derives findings and adds
  fixed-seed runtime probes.
- No `prior/` folder exists in this directory; `probes/` only gained the five
  new probe scripts and their `.out` files.
- No `src/`, test, catalog, configuration or `lat.md/` file was modified.

## Implementation status

Implemented on 2026-12-30 against the current tree. Every finding was fixed at
its root cause; no guards, tests or schemas were weakened.

| Id | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| H-01 | Medium-High | Implemented and verified | `src/farmbench/engine/bees.ts` `colonyWaterDrawLPerTick`, `consumeColonyWater`; `src/farmbench/engine/observe-views.ts` `waterDrawLPerDay`; conditions passed from `createApiarySystem`, `projectApiaryBlocks`, `apiaryQuality`, `apiaryForageAlerts` | `hive-water-stress-forage-dearth.test.ts` draw-band test; orientation probe day 230 `waterDrawLPerDay 5.36` vs fresh `4` |
| M-01 | Medium-High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater` (acceptedL billing, capacity refusal, replay-safe idempotency) | Refill probe near-full: 50 L requested → 10 L accepted, 10¢ billed, `newWaterL 300`; new test near-full billing |
| M-02 | Medium | Implemented and verified | `src/farmbench/engine/apiary-quality.ts#settlementForageIndex`, `apiaryObservationProjection` (drought term applied with severity); `observe-views.ts` apiary block | Orientation probe day 230: published `forageIndex 0.113` equals gate product `0.904 × 0.125` |
| M-03 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts` `BeeUpdate.waterStressed`, `updateColony`, `createApiarySystem` (recovery suppressed, net water debit) | New test: health 90 → 89.5 under `waterStressed`; stress probe 12 ticks dry 75.5 vs watered 92 |
| M-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` enabling tool precedence | New test: stressed colony returns `manage_bees action=water`; orientation probe |
| M-05 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts` `WATER_HAUL_CENTS_PER_L` (1), health debit unmasked; `src/farmbench/engine/apiary-quality.ts#extractionLabour` half-hour rounding | Profit probe seed 1: dry health 0 / value 0 vs watered health 96 / value 18,586; `delta NAV +18,290¢` for `waterSpendCents 296¢`; sale `OK` |
| M-06 | Medium | Implemented and verified | `src/farmbench/engine/apiary-quality.ts#droughtDesiccationFactor`, `DROUGHT_DESICCATION_FLOOR` (0.1) | New test: `droughtDesiccationFactor(1) > 0` |
| L-01 | Low | Implemented and verified | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` uses `bloomActive` for `forageGates` | Orientation probe inspect day 230 `forageGates.bloom 0.3` |
| L-02 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees.ts` establish seeds `waterL: COLONY_WATER_DEFAULT_L` | New test + draw probe `persistedWaterL 4` at establish |
| L-03 | Low | Implemented and verified | `src/farmbench/engine/bees.ts#colonyWaterStressed` shared post-draw predicate used by `consumeColonyWater` and `colonyWaterObservation` | New test reserve 1 → stressed; draw probe `reserve 1 → waterL 0, stressed true` |
| L-04 | Low | Implemented and verified | `src/farmbench/tools/livestock/apiary.ts` `manage_bees` description (300 L cap, 1 ¢/L, no rain refill) | Description text updated; `manage_bees` tool surface |
| L-05 | Low | Implemented and verified | `src/farmbench/tools/livestock/apiary.ts` description; `src/farmbench/tools/livestock/registry-apiary-harvest.ts` harvest data `enablingTool: 'sell_product'` | Profit probe harvest response contains `enablingTool: 'sell_product'` and sale returns `OK` |
| L-06 | Low | Implemented and verified | Whole-pound flooring retained and documented; `extractionLabour` billed in half-hour steps; harvest description names chain audit | Profit probe harvest: `extractionLabourHours 0.5`, `extractionLabourCents 1084`, `unharvestedKg 0.26` |


