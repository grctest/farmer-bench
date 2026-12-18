# Stage 7 — Profit and repeatability (source-verified; runtime not re-probed)

**Verdict: Not verifiable from source alone.** The source proves each cost/value posting has a single owner and that stands/harvest summaries survive a year boundary. It cannot prove that a fixed-seed 365-day persona run reaches a profitable terminal state, and no dispatcher probe was authorized, so no profitability number is claimed.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tools / actions | `plant_field` → `activate_work_order` → Night scheduler → `harvest_field`/work-order harvest → sale outlets (`sell_spot`, `sell_direct`, `settle_elevator`), `get_nav_breakdown`, `get_observation`; `terminate_crop` for failed stands | source-verified |
| Registration / availability | all in `field_work`/`scheduler`/`markets`/`observe`; no persona-only domain gate; `providerVisibleTools` admits them | source-verified |
| Handler / engine mutation chain | planting work order (`registry-work-order-planting.ts`) → scheduler seed charge (`scheduler/index.ts#1440-1499`) → whole-field `applyPlantCompletion` or zoned `applyZoneDECommit` → `createCropStand`/`plantZone` → Night agronomy → harvest completion → inventory lot → sale via engine-authoritative quote | source-verified |
| Scheduler / Night caller | `createSchedulerSystem` Night pass: `runNightAutomations`, paused-order cancel, dispatch, `postWorkOrderCosts` (fuel/wear via `dieselQuoteCentsPerL`), crop completion | source-verified |
| Persisted state / invariants | seed once-key (`seedSettled`, `inputMarketSeedConsumption.workOrderIds`), ledger once-keys (`hasLedgerOnceKey`), `assertStateInvariants`, `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` retained four years | source-verified / committed-artifact |
| Observation / alert | `buildObservation` exposes work orders, alerts, notices, deadlines, NAV and opportunities; `get_nav_breakdown` exposes scoring basis; `get_field_status` exposes stand value (blind on zoned opening — F-SP-05) | source-verified |
| Ledger / NAV settlement | seed debit / cash-or-inventory credit once; harvest lot revenue net of harvest cost in `HarvestSummaryRecord`; `computeNav` holding + forced-liquidation marks; sale paths use engine quote and ignore caller price | source-verified |
| Repeatability / year boundary | zone histories and harvest summaries use year indexes; crop stands and field history persist; second planting cycle requires a new work order and fresh seed charge | source-verified |

## Cost/benefit reconciliation (source-derived, not a profit claim)

| Term | Authority | Single-shot evidence | Class |
|---|---|---|---|
| Seed cost | `provisionalCropSeedCostCents` (10% of gross) or actual inventory value | `seedSettled` + `inputMarketSeedConsumption` + ledger debit/credit | source-verified |
| Machine/operator time | scheduler capacity + `postWorkOrderCosts` | work-order id keyed; fatigue/shift caps | source-verified |
| Fuel / wear | `dieselQuoteCentsPerL`, `machineFuelBurnL`, `applyMachineWear` | per completed work order | source-verified |
| Establishment loss | `plantingSeedbedFactor`, `downForceEstablishmentFactor`, `plateMeterEstablishmentFactor`, seed-lot factor, frost/crust kill | folded into `yieldPotentialPerAcre` / `cumulativeQuality` — **not applied on the zoned opening (F-SP-04)** | source-verified |
| Replant | second planting work order with `replant:true`, seed charged again | `REPLANT_REQUIRED` gate + once-key per order | source-verified |
| Yield / harvest | `yieldPotential` × quality, `harvestToInventory`, grade/moisture settlement | `HarvestSummaryRecord` `netCents = revenue - cost` | source-verified |
| NAV | `computeNav`, `zoneCropValues`, forced-liquidation haircuts | persisted stands only; failed = 0 | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| No seed double charge across booking + scheduler + hooks | three once-keys (work-order `seedSettled`, consumption list, ledger) | source-verified | Pass |
| Every sale outlet enforces engine price gates | `spotQuoteForLot`/`sellSpotLot`, market-sale redirect, ignored caller price keys | source-verified | Pass |
| NAV counts growing stands and liabilities once | `computeNav`, `accountBalanceCents`, `zoneCropValues` | source-verified | Pass |
| Year boundary keeps harvest records | `HarvestSummaryRecord`, `assertHarvestSummaryState` | committed-artifact | Pass |
| A second planting cycle repeats | new work order + fresh seed gate; no auto-replant | source-verified | Pass technically |
| Full 365-day run reaches terminal state without harness faults | not executed | not re-probed | ⏸ |
| Seed 1 persona profitability | no probe, no reference figure used | not re-probed | ⏸ |

## Bottom line

- **Technical support:** Partial — the loop is coherent on zone-less fields; on the default opening the persona's establishment economics (seedbed/downforce/population/plate/cleanout) are absent from settlement and from observation (F-SP-04, F-SP-05).
- **Economic viability:** Not verifiable. No runtime probe; neither seed-1 nor generic reference profitability was assumed. Source confirms posting integrity but cannot establish persona profit.

**Findings:** F-SP-04 (Critical), F-SP-01 (High), F-SP-05 (High), F-SP-02/03/06 (Medium). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).
