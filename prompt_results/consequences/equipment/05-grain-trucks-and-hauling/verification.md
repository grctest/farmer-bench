# Verification — 05-grain-trucks-and-hauling

Source-only audit. Runtime was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run.

## Run identity

- Seeds 1, 2, 3; standard ruleset; observability full; perturbation baseline; 365-day horizon (730-day for carryover/year-boundary rows); realism_v1 for zoned/grid-specific drift and buffers where applicable.
- No authorized fixed-seed public-dispatcher probe; no call hashes to record.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), relevant non-test `lat.md/*.md` docs, root README/CHANGELOG context, and the listed source anchors.
- Every `src/...#symbol` cited was verified present via read/grep before citing; only real ids/symbols are cited and missing seams are marked MISSING.

## Symbols verified (sample)

- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
- `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `#HaulLoadGateCode`
- `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`
- `src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS`; `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`; `#springFrostRestrictionsActive`; `src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis`
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `#operatorQualifiedForOperation`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- truck + order + `L-<order.id>-ELEV` receipt state
- haul/delivery/road observations with `enablingTool`
- `src/farmbench/engine/machinery.ts#repairMachine`; `src/farmbench/engine/shop.ts#openRepairJob`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/tools/registry/logistics.ts#haulDistanceKm`; `#rankHaulDestinations`
- `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb`
- `src/farmbench/engine/elevator.ts#truckLoadsForBushels`; `#DEFAULT_BUSHEL_WEIGHT_LB`; `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`; `#chargedRoadKm`
- activation + Night tick
- crash/spill-release object MISSING; haul state persisted
- `HaulLoadGateCode` refusals
- split/rebook handlers
- `L-<order.id>-ELEV` provenance
- `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU`
- haul orders at/over limits
- `src/farmbench/engine/calibrated-livestock.ts#springFrostRestrictionsActive`; `src/farmbench/engine/calibration.ts#tyreFuelUpliftPct`
- bounded handlers
- `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`; `#FUEL_TANK_RESERVE_L`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`
- Night compounding
- tick-persistent state
- progressive alerts
- bounded recovery
- graded discount
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- haul + unload_grain chain
- capacity slot model (`capacityResourcesForState`)
- pause + rebind handler
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `#storedQuantityInStructure`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- multi-entity state
- propagation alerts
- `src/farmbench/engine/finance.ts#recordCustomWorkSale`
- provenance gate
- once-only spread postings
- rollover path
- rollover invariants
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
- durable mutation
- deterministic receipt id

## Year-boundary and replay assertions

- Year-boundary: residue, contamination, resistance, carryover, REI/PHI, wear, debt, lot provenance/quality, wet holding, receivables, penalties and buyer standing persist across the crop-year rollover with no silent reset; the same buyer/disposal gate applies after rollover.
- Replay: deterministic ids (harvest lot ids, hauling `L-<order.id>-ELEV` receipts, completion flags such as `hasCombineLossApplied`) converge dual completion/Night hooks idempotently; the ledger posts once; NAV is durable via `computeNav` / `forcedLiquidationNav` / `scoreFarmRun`.

## Unverified items (explicitly NOT claimed)

- No runtime success is claimed for any chain; all verdicts rest on source-verified wiring, not execution.
- Fire-ignition callers, dedicated spill-release/containment state, and trailer/grain-path cleanout-record helpers marked MISSING were not verified and are recorded as findings, not behavior.
- Advisory projections, helper-only constants, and historical `prompt_results/` reports were not used as proof of current behavior.
