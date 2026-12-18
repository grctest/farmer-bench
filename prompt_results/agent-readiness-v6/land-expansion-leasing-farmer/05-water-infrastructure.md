# Stage 5 — Water and infrastructure

**Verdict: Partially functional.**

The water and infrastructure surface is broad and reachable: rights are
field-scoped with volume/flow/expiry, pumping energy is priced from persisted
rights and well state, drainage and failed assets gate field work, winterisation
and burst repair are exposed, and infrastructure assets have registration,
inspection and repair verbs. The defects found are at the edges: a caller can
stamp pivot uniformity into state (LAND-11), and the capital economics of a
water right are markedly adverse (cost capitalized to `land` versus a flat
$10/acre NAV residual). No defect in the core rights/flow/volume settlement was
proven in the traced path.

## Evidence matrix

| Public tool / action | Registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buy_water_right` (`action: buy_water_right`) | `src/farmbench/tools/registry/water.ts` order 104, domain `water`, phase `M/A/E` | phase + agent-admitted; `withRequiredArgs` requires a field/source alternative | `waterToolEntries`; `acquireWaterRight`, `waterSourceDroughtAvailability`, `waterSourceDailyCapacityLpm` | field-scoped `WaterRightState` + well; drought cut applied at settlement | `checkIrrigationFeasibility` in irrigation settlement | `usedMl ≤ annualLimitMl`, well capacity/condition bounds (invariant hub); re-buy keeps used Ml | returns right/well ids, cost, capacity, parity basis, drought factors, ignored `acres`/energy price | `land` debit / `cash` credit for the purchase cost | source-verified |
| `get_water_status` (`action: get_status`) | same file order 103 | phase `*` | `waterToolEntries` | none | none | reads rights/wells/events | remaining litres, recommended source, per-field well capacity, pumped today, winterisation, burst, projected energy | no posting | source-verified |
| `test_well` | `src/farmbench/tools/registry/water.ts` order 105 | phase | `waterToolEntries` | well test record | none | well must exist | publishes capacity/parity | test fee | source-verified registration only |
| `install_tile` | `src/farmbench/tools/registry/field-work.ts` order 19 | phase | `fieldWorkToolEntries`; `installTile` | tile system on the field | `dailyTileDrainageMm` at agronomy | drainage bounds checked by `assertDrainageState` | status via `get_drainage_status` | install cost | source-verified |
| `winterise_irrigation` (`action: winterise`) | `src/farmbench/tools/registry/field-work.ts` order 15.15 | phase | `fieldWorkToolEntries`; `createWinteriseIrrigationWorkOrder` | stamps `winterisedYearIndex`/`winterisedDay` | `agronomy-field-weather` burst check at Night | winterisation deadline day 280 | `get_winterisation_status` publishes deadline/days/burst state | 6,000 cents close-out versus 65,000 burst | source-verified |
| `get_winterisation_status` | `src/farmbench/tools/registry/infrastructure.ts` order 59.97 | phase `*` | `infrastructureToolEntries`; `winterisationStatus` | none | none | reads field stamps and water system presence | deadline, days until, burst active/until, enabling tool | no posting | source-verified |
| `repair_burst_pipe` | `infrastructure.ts` order 59.98 | phase | `infrastructureToolEntries`; `burstPipeOutcome`, `clearBurstFromField` | clears burst stamp and cost-posted marker | the Night burst charge is the billing authority | `costAlreadyPosted` prevents a double charge | returns repair cost and `settledFrom` | `repairs` debit / `cash` credit when not already posted | source-verified |
| `register_infrastructure_asset` | `infrastructure.ts` order 59.91 | phase | `infrastructureToolEntries`; `addInfrastructureAsset`, `infrastructureRegistrationCostCents` | appends an `InfrastructureAssetState` | `advanceInfrastructureNight` failures | inventory cap `MAX_INFRASTRUCTURE_ASSETS`; `assertInfrastructureState` | `get_infrastructure_status` | registration cost | source-verified |
| `inspect_infrastructure_asset` / `repair_infrastructure_asset` | `infrastructure.ts` orders 59.92/59.93 | phase | `infrastructureToolEntries` | inspection stamps, condition/repair | `advanceInfrastructureNight` | failed access/drainage assets block field work via `infrastructureBlocksField` | status names failed asset ids, kinds and repair tool | repair cost | source-verified |
| `get_infrastructure_status` | `infrastructure.ts` order 59.94 | phase `*` | `infrastructureToolEntries` | none | none | reads assets | asset rows, failures, next tools | no posting | source-verified |
| `get_power_status` | `src/farmbench/tools/registry/operations.ts` order 80 | phase `*` | `operationsToolEntries`; `powerAvailable`, `generatorReserveHoursForState` | none | `advancePowerNight` | power/seam bounds | grid/generator/fuel/automation-paused rows | no posting | source-verified |
| `inspect_pivot` | `field-work.ts` order 15.16 | phase `*` | `fieldWorkToolEntries`; `walkPivotInspection` | writes `pivotUniformityPct` from caller input | read by `pivotUniformityFactor` at irrigation settlement | field-level number | returns clogged/under-watered share/recommendation | no posting | source-verified |

## Traced end to end

- **Rights, volume and flow.** `acquireWaterRight` creates `WR-<fieldId>` with
  `priorityYear`, an expiry at `yearIndex + max(1, years)`, a well at 0.65 pump
  efficiency and condition 100. `buy_water_right` prices the purchase from the
  catalog source (annual megalitres, max flow, field acres), refuses a source
  with zero drought availability, clamps flow to the reliable value, and
  discloses a capacity regression unless the caller explicitly allows it.
  Re-buying carries this year's used megalitres, clamped to the new limit, so it
  cannot reset the annual cap.
- **Energy.** `irrigationEnergyCostCents` divides megalitres by pump efficiency
  (clamped 0.05..1) at 1.8 kWh/ML and 12 cents/kWh; `get_water_status` publishes
  both the catalog ideal and the settled efficiency-adjusted cost per ML.
- **Drainage and trafficability.** Tile design is bounded, `installTile` writes
  the system, and `effectiveDrainageCoefficientMmPerDay` derates for condition,
  a blocked outlet and failed ditch/culvert/lane/entrance assets.
  `infrastructureBlocksField` blocks only failed access/drainage assets.
- **Burst gates.** Irrigation is refused with `PIPE_BURST_IRRIGATION_CODE`
  until `repair_burst_pipe` clears the stamp; the Night burst is the single
  billing authority and the tool clears without a second charge when the cost
  was already posted. The tool synthesises a worst-case failed outcome
  (`winterised: false, overdue: true, coldSnap: true`) when no cost was posted,
  so a mild burst would be billed at the 65,000-cent maximum; in the normal
  path the Night settlement has already posted, so this is an edge case, not a
  proven overcharge.
- **Power.** `powerAvailable` is grid supply or an automatic-transfer generator
  with fuel; `advancePowerNight` burns fuel during an outage and stops
  automation. `refuel_generator` prices the delivered fuel from the yard
  supply.

## Water capital economics (source-derived)

`buy_water_right` capitalizes the cost to the `land` ledger account, while
`src/farmbench/engine/scoring.ts#waterRightCapitalCents` prices held rights at
`acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` = `acres × 1,000` cents with no
market-price authority. For a 40-acre field and a typical catalog source the
purchase cost is on the order of several hundred thousand cents while the NAV
residual is 40,000 cents. The docs explicitly call the residual a documented
estimate (`lat.md/scoring.md`), so this is reported as an economic weakness, not
a defect: buying a water right is a capital expense whose within-season NAV
recovery is small, and it only pays if the irrigation it enables raises yield by
more than the cost.

## Defects

- **LAND-11 (Low)** — `inspect_pivot` writes the caller's `uniformityPct`
  straight into `field.pivotUniformityPct`, the same state the irrigation
  settlement reads through `pivotUniformityFactor`; no persisted meter evidence
  is required and `service: true` clears clogs without a priced service.

## Limits

No runtime probe. The water/infrastructure settlement path was sampled at the
named authorities, not exhaustively traced; the stage verdict reflects the
absence of a proven defect in the sampled core, not a proof of correctness.
