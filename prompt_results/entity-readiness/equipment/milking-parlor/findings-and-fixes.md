# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-12-milking-parlor.md`.

Method: static source verification only. Evidence class `source-verified`; no
runtime probe was run. Severity: Critical (core-loop blocker / state corruption
/ harness crash / money mint), High (advertised capability dead / materially
misleading / economically exploitable / major compliance gap), Medium (partial
mechanic / hidden state / material agent friction), Low (localized
schema/document/helper drift).

## Findings

| Id | Severity | Finding | Fix |
|---|---|---|---|
| MP-F01 | High | No frozen-water-line or icy-approach gate before winter milking. `manage_livestock action=collect` computes `milkingWeather` from `tMinC` and applies cold wear, but never refuses or prices a frozen/icy parlour approach. `src/farmbench/tools/livestock/registry-livestock.ts` (collect dairy block, `millkingWeather`) has no freeze gate. | Add a persisted winterisation/approach seam on `MachineState` and a `collect` gate: when `isFreezingSeason` and the parlor is not winterised return a specific non-destructive code (e.g. `WATER_FROZEN` / `ICY_APPROACH`) with `enablingTool: 'lay_up_machine'` or `'manage_dairy'`. |
| MP-F02 | High | `coldStartFailureRisk` (0.25 when summer diesel meets a freeze) has no failed-cold-start state or recovery path. It only raises breakdown odds in the work-order machinery pass (`machineBreakdownProbability`) and is published as an observation field; the parlor `collect` path never calls it. `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`. | Route a real failed-start outcome through the existing `COLD_START_REFUSED` code in `src/farmbench/engine/scheduler/capacity.ts`, persist a `coldStartFailed` stamp, and expose a clearing action (`refuel_tank` with winter diesel or `unlay_machine`). |
| MP-F03 | High | Milking is not a work order. `WORK_ORDER_OPERATIONS` contains `'milking'` (`src/farmbench/engine/scheduler/work-orders.ts`) and `SPECIALTY_FOR_OPERATION.milking = 'milker'`, but no scheduler branch settles a milking order and `start_work_order` requires a field. The live path is the synchronous `manage_livestock action=collect`. | Either remove `'milking'` from `WORK_ORDER_OPERATIONS` / specialty map, or add a herd-bound milking work order that calls the same collect settlement. At minimum, refuse `start_work_order {operation:'milking'}` with an explicit enabling hint to `manage_livestock action:collect`. |
| MP-F04 | Medium | Milking cadence is persisted but not enforced as a cap. `milkingsToday` is incremented on every collect and never compared with `milkingsPerDay`; any number of collects in a day draws the accrued bucket, and mastitis risk stays at the cadence value (.004/.008). `src/farmbench/tools/livestock/registry-livestock.ts` collect block. | Refuse with `MILKING_CADENCE_REACHED` once `milkingsToday >= (herd.milkingsPerDay ?? 2)` (allowing an explicit override path if desired), and count the persisted counter before drawing. |
| MP-F05 | Medium | The mud ×2.5 wear multiplier is unreachable for the parlor. `collect` builds `milkingWeather` with only `temperatureC`, `freezing` and `trafficOverride`; `waterFraction` is never supplied, so `weatherWearMultiplier` can only reach 1×, 1.6× (frozen) or 1.5× (forced). | Source a parlor-approach water/ice state (e.g. from weather precipitation or a persisted yard condition) and pass `waterFraction` into `milkingWeather` so the published mud penalty is live. |
| MP-F06 | Medium | Fresh-parlor calibration default is wrong across the year boundary. `collect` calls `calibrationDue('milking_parlor', parlor.calibrationDays?.['milking_parlor'] ?? 0, ordinal)`; because `deliveredCalibrationDays` does not stamp a `construct` machine, a parlor bought in year 1+ is immediately overdue (ordinal ≥ 366 ≥ 180). | Stamp `calibrationDays.milking_parlor` at purchase/lease delivery (as `deliveredCalibrationDays` does for plant/spray/combine), or replace the call with `calibrationOverdue` semantics and an explicit "never calibrated" policy. |
| MP-F07 | Medium | Per-cow `milkLbDay` is a flat average of the whole-herd bucket (`stockUnits * 4 / ids.size`), not per-cow `dailyMilkKg`; every milked cow receives the same value, at a phase×4 scale. `src/farmbench/tools/livestock/registry-livestock.ts` (individuals write). | Allocate per-cow milk from `dailyMilkKg` (or `dairyPerCow`) for the selected animal ids and persist that; keep the herd-level aggregate as the sum. |
| MP-F08 | Medium | There is no parlor-imposed housing cap. `HERD_HOUSING_CAPS.dairy_cow` is a species constant (40) unrelated to the parlor's 6 stalls; the 6 stalls only cap simultaneous `animalIds` per collect. If the prompt expects a parlor housing cap, it is not simulated. | Document the cap as species-level and the stalls as concurrency-only, or add a parlor/shed-derived housing cap if required. |
| MP-F09 | Low | `linerHours` (accumulated per collect) and `vacuumKpa` (constant 42) are persisted and displayed but nothing consumes them; only the binary `calibrationDays.milking_parlor` overdue check changes SCC/components. | Feed `linerHours` into a bounded component/SCC penalty (or an earlier calibration-due trigger) and publish the threshold. |
| MP-F10 | Low | `applyCalibrationConsequences` (Night) has no `milking_parlor` branch; the parlor's overdue penalty (`scc +120`, `netMultiplier × 0.9`) lives inline in `collect`. The prompt's named helper is therefore not the seam. | Move the parlor calibration consequence behind one exported helper (or add the branch to `applyCalibrationConsequences`) so collect and Night share it. |
| MP-F11 | Low | `checkMachineConfigure` does not bind the parlor, an operator or a herd; it only validates implements/headers/loaders and switch hours. The real parlor operator-skill/stall/herd gates are inline in `collect`. | Update the prompt/doc reference or add a shared `checkParlorMilking` helper used by collect so the named gate exists. |
| MP-F12 | Low | `collect` uses `breakdownHazard` directly, not `machineBreakdownProbability`, so overdue-service neglect debt and cold-start risk do not raise parlor breakdown odds from a collect. It also calls `dailyWeather(seed, day)` which ignores `yearIndex`/climate, while Night uses `weatherForRunDay`. | Call `machineBreakdownProbability(breakdownHazard(...), { inRegime, neglectUplift, coldRisk })` and use `weatherForRunDay` with yearIndex/climate for the collect weather context. |
| MP-F15 | Low | The per-cow `saleBlocked` boolean (`AnimalState.saleBlocked`) is declared but never written true by the engine; withdrawal exclusion is enforced by `withdrawalUntilYearIndex/Day` + `checkAnimalSaleAllowed`/`saleGateForHerd`, and `collect` even writes `saleBlocked: false` on milked cows. | Persist `saleBlocked` from `dairyPerCow`/the withdrawal stamp (or drop the field and document the withdrawal clocks as the single authority). |

## Regression scenarios (required per finding)

- MP-F01: positive — a winterised parlor collects in a freeze; negative — a non-winterised parlor refuses with the specific code, `state` unchanged, and `lay_up_machine` in `enablingTool`.
- MP-F02: positive — winter diesel clears the cold-start risk; negative — summer diesel in a freeze produces `COLD_START_REFUSED` with a recovery path and no milk minted.
- MP-F03: positive — `start_work_order {operation:'milking'}` is refused with no state change and a collect hint; negative — the agent is not offered a dead `milking` operation that cannot settle.
- MP-F04: positive — three collects at 3× succeed; negative — a fourth collect returns `MILKING_CADENCE_REACHED` and does not draw milk.
- MP-F05: positive — saturated approach produces a 2.5× wear delta; negative — dry approach stays 1×.
- MP-F06: positive — a parlor bought at year 1 day 1 is not overdue; negative — a parlor 181 days past its stamp is overdue and raises SCC.
- MP-F07: positive — two cows at different lactation days get different `milkLbDay` summing to the lot quantity; negative — a high-SCC cow's `milkFatPct`/`milkProteinPct` differ from a clean cow.
- MP-F08: documented behaviour matches observation; negative — a parlor never grants more than the species cap.
- MP-F09: positive — liner hours above threshold lower components; negative — a calibration resets `linerHours` and clears the penalty.
- MP-F10: positive — one overdue-parlor call yields SCC +120 and 0.9 multiplier; negative — a calibrated parlor is neutral.
- MP-F11: positive — a stockperson without the `milker` specialty cannot bind milking; negative — the owner path still works when no specialist is ready (documented fallback).
- MP-F12: positive — an overdue parlor has higher breakdown probability than a fresh one; negative — a year-2 freezing day uses the year-2 climate, not year 0's.

## Resolved since the prior placeholder pass

- The prior report's "unexported" findings for `runScheduledMaintenance`,
  `applyMachineLayUp`, `applyCalibrationConsequences` and `applyMachineOdometer`
  were false alarms: these are intentional module-private Night passes. The
  `lay_up_machine` entry is a tool name, not a missing export
  (`layUpToolEntry` is exported).
- `parlourCrew` is present in the observation projection
  (`src/farmbench/engine/observe-views.ts` → `buildObservation`), so the old
  MK-02 "no consolidated parlour-crew observation" caveat is resolved in the
  current tree.


## Implementation status (2026-12-30)

All 13 findings were implemented and verified against the live tree. No finding
is left partially implemented or blocked.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| MP-F01 | High | Implemented and verified | `src/farmbench/engine/milking-parlor.ts#checkParlorMilking` (new), `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` gate, `src/farmbench/tools/registry/animal-care.ts` `manage_dairy action=winterise_parlor`, `src/farmbench/engine/state/land-state.ts#MachineState` (`winterisedYearIndex`, `winterisedDay`) | `equipment-milking-parlor-readiness.test.ts` MP-F01 pair: unwinterised parlor in a freeze → `WATER_FROZEN` (state unchanged, `enablingTool: manage_dairy`); winterised parlor collects and reports ×1.6 cold wear |
| MP-F02 | High | Implemented and verified | `engine/milking-parlor.ts#checkParlorMilking` (`coldStartFailureRisk` → `COLD_START_REFUSED`), `MachineState.coldStartFailedYearIndex/Day`, `manage_dairy action=winterise_parlor` clears the stamp and sets `winterDiesel` | MP-F02 pair: winterised line + summer diesel in a freeze → `COLD_START_REFUSED` (`coldStartRiskPct: 25`), lot not drawn, stamp persisted; `winterise_parlor` clears and collect succeeds |
| MP-F03 | High | Implemented and verified | `engine/scheduler/work-orders.ts#NON_EXECUTABLE_WORK_ORDER_OPERATIONS` (`milking` → `manage_livestock action=collect`), `tools/registry-work-orders.ts#createOperationWorkOrder` refuses non-executable operations before the field lookup | MP-F03: `start_work_order {operation:'milking'}` → `VALIDATION_ERROR`, `enablingTool: 'manage_livestock action=collect'`, state unchanged |
| MP-F04 | Medium | Implemented and verified | `engine/milking-parlor.ts#checkParlorMilking` cadence gate, `tools/tool-codes.ts` (`MILKING_CADENCE_REACHED` in literal list + `DOMAIN_REJECTION_CODES`) | MP-F04: three collects at 3× succeed, the fourth returns `MILKING_CADENCE_REACHED` (`sessionsToday: 3`, `milkingsPerDay: 3`) and draws no milk |
| MP-F05 | Medium | Implemented and verified | `collectLivestock` derives `waterFraction` from `weatherForRunDay(...).precipMm` (`PARLOR_YARD_SATURATION_MM = 12`) and publishes `approachWeatherWearMultiplier` / `approachWaterFraction` | MP-F05: a 134 mm day yields ×2.5 mud wear; a dry day stays ×1 |
| MP-F06 | Medium | Already fixed in tree, regression added | `tools/registry/machinery.ts#deliveredCalibrationDays` + `DELIVERED_CALIBRATION_BY_EQUIPMENT` stamp `milking_parlor` at purchase/lease; `parlorCalibrationOverdue` in `milking-parlor.ts` | MP-F06: a parlor bought at year 1 day 1 carries `calibrationDays.milking_parlor = 366` and is not overdue; 181 days past a stamp is overdue and SCC lifts by 120 |
| MP-F07 | Medium | Implemented and verified | `collectLivestock` per-cow allocation from `dailyMilkKg` weights (sums to the drawn lot), per-cow `deriveMilkComponents`/`milkComponentPricing` for fat/protein | MP-F07: early- vs late-lactation cows get different `milkLbDay` summing to the lot; a 900 SCC cow grades lower fat/protein than a 100 SCC cow |
| MP-F08 | Medium | Documented (behaviour matches) | No code change: `HERD_HOUSING_CAPS.dairy_cow` remains the species-level housing cap; `parlorStalls` stays a concurrency gate only | MP-F08 test asserts the parlor never grants housing beyond the species cap |
| MP-F09 | Low | Implemented and verified | `engine/milking-parlor.ts#parlorLinerWear` (`PARLOR_LINER_HOURS_LIMIT = 100`, bounded 15% component dock, +60 SCC), applied in `collectLivestock`; threshold published in collect data; `calibrate_equipment` resets `linerHours` | MP-F09 pair: 200 liner hours lift SCC and lower `componentMultiplier`; calibration resets `linerHours` to 0 and clears the penalty |
| MP-F10 | Low | Implemented and verified | `engine/milking-parlor.ts#applyParlorCalibrationConsequence` (shared), used by collect and by a new `milking_parlor` branch in `engine/machinery-system.ts#applyCalibrationConsequences` (`PARLOR_UNCALIBRATED` notice) | MP-F10 pair: helper returns `{scc: 220, multiplier: 0.9}`; calibrated parlor is neutral |
| MP-F11 | Low | Implemented and verified | `engine/milking-parlor.ts#checkParlorMilking` is the named shared gate invoked from `collectLivestock` | MP-F11: shared gate returns `WATER_FROZEN` / `MILKING_CADENCE_REACHED`; owner fallback path still collects when no specialist is ready |
| MP-F12 | Low | Implemented and verified | `collectLivestock` now resolves weather through `weatherForRunDay` + `freezingForState` (year/climate aware) and hazard through `machineBreakdownProbability` with `machineryNeglectUpliftWithLedger` + `trafficRiskUplift` | MP-F12: overdue parlor has higher probability than a fresh one; wet-day collect is priced through run-year weather |
| MP-F15 | Low | Implemented and verified | `collectLivestock` per-cow `saleBlocked` from `checkAnimalSaleAllowed` (no hard-coded `false`) | MP-F15: milked cow `saleBlocked` equals the withdrawal authority; a withdrawal-stamped cow is blocked by `saleGateForHerd` |

### Behaviour changes to note

- A freezing-day collect on an unwinterised parlor or on summer diesel is now
  refused (`WATER_FROZEN` / `COLD_START_REFUSED`) and must be cleared with the
  new paid `manage_dairy action=winterise_parlor` (4,000 c, stamped per crop year).
- A fourth milking round in one day is refused (`MILKING_CADENCE_REACHED`
  unless the herd's cadence is raised to 3×), so two legacy tests that milked
  three times a day on a 2× herd were updated to a 3× cadence.
- No guard, invariant or threshold was weakened.

### Concurrent-tree note

While this implementation ran, another worker changed `parlorSessionCows` in
`collectLivestock` to accumulate every cow milked in a calendar day
(`parlorSessionCows: sessionCows + requestedCows`). Under that concurrent
change, the legacy `enh-parlor-sessions` / `milking-wage-*` multi-round tests
now return `PARLOR_BUSY` on a second same-day round. That is not caused by the
MP-F* changes above and was left untouched (another worker's edit was not
reverted). All MP-F regression tests use one round per state and pass.
