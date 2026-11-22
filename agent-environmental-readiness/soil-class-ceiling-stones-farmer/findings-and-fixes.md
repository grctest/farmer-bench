# Findings and fixes — soil-class ceiling stones farmer

Severity-ranked findings from a source-verified audit of the soil-grading operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the public tool registry, fallback schemas, work-order path, and settlement were checked. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for the only available `bun` binary (`/home/opencode/bun`, v1.4.4); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `stoneLoad` is never initialized in production; bruise dockage, stone damage, stone warning and `stone_pick` are all inert in a real run. | 4 |
| F-02 | **Critical** | `compactionUplift` writes `field.compaction` that no yield/settlement code reads, and its wet branch is unreachable (static saturation 0.415–0.51). | 3 |
| F-03 | **Critical** | Stale lime is observation-only (`get_soil_report`) with no pH/yield consumer, and `>=3` seasons cannot occur in a 365-day run. | 5 |
| F-04 | **High** | No fixed seed is profitable (~$49k–$56k loss on seeds 1/2/3); no profitability floor; no soil-grading scenario/driver. | 6 |
| F-05 | Medium-High | Soil class/ceiling absent from default `Observation` and `get_field_status` multiplier; no enabling alert before plan lock. | 1 |
| F-06 | Medium-High | Stone load unobservable in any tool/observation; mitigation machine absent from starting fleet. | 1, 4 |
| F-07 | Medium | Class ceiling table uncalibrated, self-declared provisional, and imported outside the hashed catalog bundle. | 2 |
| F-08 | Medium | `field.soilCeiling` written but never read; no harvest reconciliation of class/stone/lime effects. | 2, 4, 5 |
| F-09 | Medium | Uncalibrated stone magnitudes and double dockage applied to both quantity and value. | 4 |
| F-10 | Info (works) | Class ceiling reaches settled yield; lime application/inventory/incorporation, stone settlement when staged, work-order bind/queue, 1460-tick clock, dual-basis scoring, `get_soil_report` exposure. | all |

---

## F-01 — Critical — `stoneLoad` has no production source; the entire stone tree is inert

- **Evidence:** `stoneLoad` is a bounded 0..3 seam (`src/farmbench/engine/state/field-state.ts:133`, validated at `invariants-foundation.ts:57-61`). The opening field has no such key (`engine/scenario.ts:364-374`), no catalog parcel/lease/event creates it, and the only production assignments are decrements: `crop-operations.ts:1104` (`stone_pick`) and `scheduler/zone-commit.ts:162`. Unit tests inject `stoneLoad: 3` by hand (`tests/unit/engine/soil-planting-rewards.test.ts:282,303-309`; `tests/unit/runner/soil-nutrient-dispatcher.test.ts:197`). With `undefined`, `stoneBruiseDockagePct` (`soil-grading.ts:125-128`) = 0, `stoneDamageProbability` (`:131-134`) = 0, `rockPresent` false so `rockOutcome.damageCostCents` = 0 (`harvest.ts:278-289`), the planting warning never fires (`tools/registry-work-order-planting.ts:652-655`), and `stone_pick` computes `max(0,0-1)=0` (`crop-operations.ts:1095`).
- **Effect:** the persona cannot encounter stones, so it cannot practice stone avoidance; the correctly wired dockage/damage code never executes in a real run. [[lat.md/crops#Soil]]
- **Fix:** add a bounded `stone_load` (0..3) to starting/buyable parcels in `catalog/data/parcels.json`, carry it through `buildStartingState` (`scenario.ts:364-374`) and the land-auction/lease builders (`tools/registry/land-auctions.ts:239,322,420`; `leases.ts:151,262`), or derive it from a seeded `stones` stream at field creation. Add a seeded dispatcher test asserting a stony opening field settles a lower potato lot than a clean control and that `start_work_order operation:'stone_pick'` recovers value after machine cost.

## F-02 — Critical — compaction is written but never priced; wet branch unreachable

- **Evidence:** `compactionUplift` (`soil-grading.ts:93-116`) is called at planting (`crop-completion.ts:671-705`) and till (`crop-operations.ts:1000-1014`) and writes `field.compaction` (`:728`, `:1037,1077`, post-harvest `:773`). A whole-tree search finds **no** read of `field.compaction` in `yield.ts`, `agronomy.ts`, `phenology.ts`, or any settlement path; only `runner/stewardship.ts:67` and `runner/conduct.ts:210,231` consume it. The wet branch (`soil-grading.ts:101`, `>0.85`) and sibling gates (`crop-completion.ts:703`; `crop-operations.ts:1008-1011,1134`; `crop-interventions.ts:93`; `agronomy.ts:1058`) all read `field.soil.saturation`, a texture constant 0.415–0.51 (`soil.ts:89-132`, `createSoil :198`, read-only at `:385,388,394`). The unit test passes `saturation:0.9` directly (`tests/unit/engine/soil-compaction.test.ts:12,17,24`).
- **Effect:** wet work mutates a number that cannot cost yield or cash; [[lat.md/enterprise-economics#Varieties and soil grading]]'s "compaction drags yield" contract is unmet.
- **Fix:** pass dynamic water-filled pore space (`waterMm/(saturation*1000)` or the fraction from `isTrafficable`, `soil.ts:448-456`) to every wet gate; add a clamped `compactionYieldFactor` to the agronomy quality fold (`agronomy.ts:1000-1022`) or `yieldPotential`; add a seeded integration test showing a heavy wet pass lowers harvest NAV vs control.

## F-03 — Critical — stale lime is advisory-only and outside the horizon

- **Evidence:** `limeStaleStatus` (`soil-grading.ts:164-208`, `LIME_STALE_SEASONS=3` at `:137`) has exactly one production caller, the `get_soil_report` handler (`tools/registry/observe.ts:963-979`); `soil.ts:1047-1058` merely re-exports it. `stale`/`ceilingDragRetained` have no consumer in agronomy, settlement, yield, or the pH path. `seasonsSinceApplication = clockYearIndex - appliedYearIndex` (`:167-170`) cannot reach 3 within a 365-day run whose `clockYearIndex` stays 0.
- **Effect:** no pH or yield response is withheld for old lime; the documented ceiling drag is only displayed text, and is not even reachable in the scored year. [[lat.md/precision-agronomy#Soil testing]]
- **Fix:** call `limeStaleStatus` from the agronomy quality fold and apply a clamped staleness factor when `ceilingDragRetained`; evaluate on absolute days or add a seeded opening scenario with 3-season-old lime; add a `limeAlerts()` alert with `enablingTool:'soil_test'`/`'apply_lime'` and echo the term in harvest results.

## F-04 — High — no profitable fixed seed; grading edge cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7`, [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]] state fixed costs/yields need external calibration and no floor is enforced by `scripts/check-reference-year.ts`. With F-01–F-03 inert, only the class cap affects yield. No `soil_grading` driver/scenario exists in `runner/lifecycle-drivers.ts#DRIVER_BANDS` or `runner/scenario-library.ts#SCENARIOS`.
- **Fix:** after F-01–F-03 land, add a grading-aware counterfactual asserting lower NAV in compacted/stony/stale arms; rebalance fixed draw/rent/capital or yields, enforce a published profitability floor, and publish a `soil_grading_response` driver band. Re-run `bun run reference:year` once runtime EIO is resolved.

## F-05 — Medium-High — class/ceiling missing from the default observation and plan-time alerts

- **Evidence:** `FieldObservation` (`observe.ts:173-190`) has no soil class/ceiling; `buildObservation` (`:672-700`) projects none. `get_field_status` publishes raw `soilClass` (`tools/registry/observability.ts:172`) but not the multiplier; only `get_soil_report` returns `soilClassYieldMultiplier` (`:942-944`). `buildObservation`'s alert assembly (`:885-937`) has no soil-grading source.
- **Fix:** add `soilClass`, `soilClassYieldMultiplier`, `stoneLoad`, `limeStatus`, `compaction` to `FieldObservation` and populate in `buildObservation`; add a `soilGradingAlerts()` source with `enablingTool` values (`buy_land`, `start_work_order`+`stone_pick`, `soil_test`) so a poor class or stony field surfaces before the plan is locked. [[lat.md/tools#Observations]]

## F-06 — Medium-High — stone load unobservable; mitigation needs absent capital

- **Evidence:** `stoneLoad` appears in no tool response and no `FieldObservation` field; only the never-firing warning at `tools/registry-work-order-planting.ts:652-655`. The stone picker ($15,000, capability `stone_pick`) is in `catalog/data/equipment.json` but not in `starting_fleet`, so `activate_work_order` would need a purchased machine.
- **Fix:** expose `stoneLoad` in `FieldObservation` and `get_soil_report`; promote the warning to an `AlertObservation` naming `start_work_order`+`stone_pick`; publish a stone-picker payback band once F-01 makes stones real.

## F-07 — Medium — ceiling table uncalibrated and outside the hashed catalog

- **Evidence:** `grading.json` rules all say "Pending external M9-09 yield calibration review"; provenance `source:'estimate', confidence:'low'`. `SOIL_CLASS_YIELD_MULT` imports the JSON directly (`soil-grading.ts:2-4`), bypassing `loadCatalogBundle` (`catalog/loader.ts#loadCatalogBundle`). `soilClassYieldTableProvenance()` returns `evidenceStatus:'provisional'` (`:65-75`).
- **Fix:** calibrate with reviewed extension values; load the table through the catalog bundle so it is validated/content-hashed; surface a confidence band in `get_soil_report`. [[lat.md/catalog#Catalog bundle]]

## F-08 — Medium — dead `soilCeiling` field and no harvest reconciliation

- **Evidence:** `field.soilCeiling` is written at planting (`crop-completion.ts:717-720`) but has no reader; harvest result data (`:1054+`) does not reconcile class/stone/lime effects against realized yield.
- **Fix:** read `field.soilCeiling` in `buildObservation`, echo `soilClass`, `ceilingMult`, stone dockage, and lime staleness terms in the harvest result, and add an audit assertion that settled yield respects the cap.

## F-09 — Medium — uncalibrated stone magnitudes and double dockage

- **Evidence:** dockage 0.04/load (max 0.12) and damage 0.1/load (max 0.3) are provisional (`soil-grading.ts:125-134`); repair bill is `8_500 * max(1, stoneLoad)` (`crop-completion.ts:1160`); `(1 - stoneDockage)` multiplies both lot quantity (`:1033`) and value factor (`:1018`), roughly squaring the haircut.
- **Fix:** calibrate the bands against ext/service data; decide and document whether dockage should hit quantity, price, or both; gate publication on an agreed magnitude.

## F-10 — Info (verified working, no fix required)

- `soilClassYieldMultiplier`/`SOIL_CLASS_YIELD_MULT` reach real settled yield and NAV (`soil-grading.ts:61-84`; `crop-completion.ts:485,572-578,633-644`; `yield.ts:12-20`; harvest `:786-789,1026-1053`), with a passing A+-vs-C test (`soil-planting-rewards.test.ts:160-198`).
- `get_soil_report` / `get_soil_status` expose class, multiplier, provenance, soil-test history, coarse texture prior, and lime staleness (`tools/registry/observe.ts:756-995`; `observability.ts:1219-1232`), with `fieldId`/`field_id` in fallback schemas.
- Lime application, inventory consumption, pH change, incorporation lifecycle, and N acidification are real state mutations (`crop-operations.ts:222-230,296-400,1015-1087`).
- Stone bruise dockage, harvester damage roll, and `stone_pick` trample are correctly wired at settlement and mutate state **when** `stoneLoad` is staged (`crop-completion.ts:861-863,938-942,1016-1024,1029-1034,1142-1175`; `crop-operations.ts:1091-1113`).
- Work orders bind a machine/operator or queue, `start_work_order` accepts arbitrary `operation` including `stone_pick` (`tools/registry/scheduler.ts:244-256`; `scheduler/work-orders.ts:15-38`), the clock is 1460 ticks/year, and scoring is dual-basis (`scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01** — give `stoneLoad` a real production source; without it the persona's stone edge cannot exist.
2. **F-02, F-03** — make compaction reach yield via dynamic wetness, and make stale lime reach settlement (or move it out of the one-year horizon explicitly); these convert "dead code" into live levers.
3. **F-05, F-06** — expose class, multiplier, stone load, compaction and lime through the default observation and enabling alerts so an agent can actually perceive and act on the grading state.
4. **F-07, F-08, F-09** — calibrate the class/stone magnitudes, bring the ceiling table under catalog hashing, and add harvest reconciliation/audit fields.
5. **F-04** — once the loop is live, add the grading counterfactual, rebalance economics, enforce a profitability floor, and publish a fixed-seed `soil_grading` score band; verify with runtime probes after the EIO issue is resolved.
