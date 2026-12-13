# Stage 13 - Profit, invariants and repeatability

**Stage verdict: Partially functional technically; economic viability not established.**
**Evidence basis:** source-only; runtime **not re-probed**. No fixed-seed 365-day run was executed.

## Intended reality

Reconcile a fixed-seed alfalfa year through seed (17.5 lb/ac), lime, P/K, crop protection, fuel, baling, freight, insurance and custom work, then through four graded cuts, receivables, inventory and NAV. The 6 t/ac x 15,000¢/t reference is a paper gross. Grade, rain damage, bale moisture and stand age must move the realised figure. A second and third season must prove `alfalfaStandAgeFactor` decay, the perennial stand persisting and the +2% rotation bonus to the following crop are durable, then guard paths must fail safely (late seeding, rain on the windrow, wet baling, aged stand).

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Reference is an illustration | `catalog/data/crops/alfalfa.json` (`6 t/ac`, `15000`, `spot_reference`) | source-verified |
| Costs post | seed/fertiliser consumption, fuel/wear (`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`), baling labour, haul, insurance, storage | source-verified |
| Graded cuts and sale | `market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/forage.ts#baleForage` | source-verified |
| NAV/scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` | source-verified |
| Invariants across tick/year | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` | source-verified |
| Perennial stand persists | perennial valuation branch in `crop-completion-harvest.ts`; four-year expiry in `crop-completion.ts:1818` | source-verified |
| Stand-age decay | `crop-quality.ts#alfalfaStandAgeFactor` (-8%/yr, floor 0.65) | source-verified |
| +2% rotation bonus to successor | `crop-quality.ts#refinedRotationQualityFactor`; reaches the successor's cumulative quality | source-verified |
| Guard paths fail safely | late seeding (`finalPlantingCoverage`), rain on windrow (`advanceForageNight`), wet baling (`WET_BALING_COMBUSTION_RISK`), aged stand (factor + expiry) | source-verified |
| Bankruptcy gate | `src/farmbench/engine/scoring.ts#bankruptcyReason` | source-verified |

## End-to-end trace

- **Public tool/action:** the full season surface (`order_input`, `plant_field`, `manage_forage`, `harvest_field`, sale tools, `end_day`/`end_phase`).
- **Schema/registration/availability:** per-domain groups; phase gating in `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Handler:** `invokeTool` dispatch.
- **Engine mutation:** field, inventory, ledger, finance.
- **Scheduler/Night caller:** `src/farmbench/engine/tick.ts#runTick`; scheduler, market and finance systems.
- **Persisted state/invariants:** full `FarmState`.
- **Observation/alert:** `buildObservation`.
- **Ledger/NAV settlement:** `postLedgerEntry`; NAV in `scoreFarmRun`.

## Discrepancies and limits

- **ALF-01/ALF-02** mean the four-cut annual assumption in `perennialStandValueCents` and yield division is not realizable; **ALF-03** over-penalizes aged stands. Economic claims are premature.
- No run was executed, so no profitability, multi-season or terminal-state claim is made.
