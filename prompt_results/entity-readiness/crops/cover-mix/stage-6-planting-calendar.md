# Stage 6 — Planting calendar: right, too early, too late

Determines whether the Sep 1 – Oct 5 window, 0 °C soil gate, calibrated timing factors and final-planting/deadline logic are live for cover_mix, and whether replant rebinds seed/machine into a new stand.

## Persona question

Can an agent plant a cover mix only inside Sep 1 – Oct 5, understand that "too late" forfeits the N credit, and replant a failed stand with a real work order?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Sep 1 – Oct 5 window is catalog truth | source-verified | `cover_mix.json:13-20`; `catalog/crops.ts#validateDateWindow:126` | Pass (catalog) |
| Window enforced or published to the agent | source-verified | `withinPlantingWindow`/`cropCalendarWindow` have **zero callers** (`catalog/crops.ts:178-201`); `get_crop_guide` generic bulletin (`observability.ts:824-877`) | **Fail (CM-06)** |
| `PLANTING_SLOPES.cover_mix` optimum day 258, slopes, 4 °C gate | source-verified | `engine/timing-curves.ts:123-130,#plantingDateYieldFactor:138,#soilTemperatureGate:179` | Pass (slopes present) |
| `calibratedPlantingYieldFactor` / `calibratedPlantingSoilTempGate` | source-verified | `timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate:335`; `crop-completion.ts:496-502` | Partial (calibrated row for cover_mix not published) |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR = 0.7` live and coherent for null yield | source-verified | `timing-curves.ts#FINAL_PLANTING_DAYS:744` (no cover_mix row), `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:507-514` | Partial — void factor multiplies zero yield (CM-06) |
| 0 °C establishment base | source-verified | `cover_mix.json:5`; `phenology.ts#gddForDay:270` | Pass |
| Soil-temp gate actually gates planting | source-verified | `timing-curves.ts#soilTemperatureGate:179` used only in `engine/crop-zones.ts:328-330` (realism_v1) | Fail in `standard` |
| Replant rebinds seed and machine, produces new stand | source-verified | `registry-work-order-planting.ts#createPlantingWorkOrder:385` (`replantRequested:459`), `resolveSeedInventory:659`, `bindRunnableCropWorkOrder` | Pass |
| Insurance prevented-planting uses same calendar | source-verified | `RMA_CROP_PROFILES` = corn/soybean only (`calibrated-finance.ts:132-161`); `preventedPlantingCentsForCrop` typed `RmaCropId` (`insurance-engine.ts:185`) | Fail (no cover_mix coverage) |

## Full trace

- **Public tool/action + schema:** `plant_field` (`field_work`, phase `M/A/E`, required alternatives `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits` at `registry.ts:262-266`), `replant` variant, `claim_prevented_planting` (`insurance`).
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#REQUIRED_TOOL_ARGS:258`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`; `plant_field` available from first Morning.
- **Handler:** `createPlantingWorkOrder` (`registry-work-order-planting.ts:385`) verifies catalog crop, accepts cover_mix because it has a soil service credit (`:421-432`), reads only `seed_rates[0]` (`:595`), computes `populationFactor` from seed units (`:643-644`), rejects pending-field (`:573-581`), binds/queues machine+operator via `maybeActivateCropWorkOrder`.
- **Engine mutation:** `applyPlantCompletion` (`crop-completion.ts:460-741`) creates stand with GDD target 750, base 0 °C, upper 25 °C, `yieldPotentialPerAcre = 0` for cover crop (`:577`), null price → `referencePriceCentsPerUnit = 0` (`:638`), discards `soilCredit` (`:639,679`).
- **Scheduler/Night caller:** `engine/scheduler/index.ts:1623,1674`; night frost/window gates in `weather.ts`/`work-windows.ts`.
- **Persisted state + invariants:** work order effect carries `seedUnits`, `populationFactor`, `finalPlantingOverride`; `state/invariants.ts:89` enforces work-order consistency. Zoned soil-temp gate only in realism (`crop-zones.ts:328`).
- **Observation/alert:** no window or deadline in `get_crop_guide`; `get_field_status` publishes `predictedFloweringDay`, not a planting window. `work-order-planning.ts:174` publishes final day only for crops in `FINAL_PLANTING_DAYS` (cover_mix absent).
- **Ledger/NAV settlement:** seed cost from `resolveSeedInventory` / `provisionalCropSeedCostCents` (0 for null-yield/null-price unless a seed lot is consumed); no service credit posts (CM-01).
- **Exact source symbols:** `catalog/crops.ts:178-201`; `timing-curves.ts:123,179,335,744,782,795`; `crop-completion.ts:496-514,577,639`; `registry-work-order-planting.ts:385,421,595,643`; `registry.ts:262`; `calibrated-finance.ts:132`; `insurance-engine.ts:185`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | `plant_field` registered once, schema admits crop/seed units. |
| Reachable | Pass | No hidden state prerequisite beyond field/cash/machine. |
| Executed | Pass | Work order binds or queues and creates a stand. |
| Effective | Partial | Stand created, but timing economics are zero and window unenforced. |
| Observable/recoverable | **Fail** | Window, optimum, final date and soil gate not published (CM-06). |
| Settled/durable | Partial | Stand persists; credit absent. |
| Repeatable/economical | Partial | Replant works; no economic timing signal. |

## Stage verdict

- Technical support: **Partial** — planting executes; calendar semantics are catalog-only and inert.
- Economic viability: **Not verifiable** — no timing-driven value.
