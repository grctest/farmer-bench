# Stage 13 — Profit, invariants and repeatability

**Verdict: partially functional / not verifiable.** Gates E/R/X/F/O/S pass on
static evidence; P (repeatable-and-economical, fixed-seed 365-day run) **not
verified**. Evidence class: **source-verified** for modeled paths; **not
runtime-probed** for outcomes; **historical** for prior economic leads.

## Persona / horizon

Seed `1` (declared, not re-probed), `realism_v1`, canonical opening, 365-day
horizon. No dispatcher probe or test run was authorized, so no terminal-state
or profitability claim is made.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Full cost stack modeled (seed, N/P/K, lime, crop protection, 7 L/ha planting, hive, fuel, drying, freight, insurance, custom work) | `fertilizer.ts#fertilizerNutrientApplication`, `machinery.ts#machineFuelBurnL`, `input-market.ts`, `apiary-booking-fee.ts`, `drying.ts#dryerBatchFuelGallons`, `elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM`, `insurance-engine.ts`, `finance.ts#publishedCustomWorkOffers` | source-verified |
| Graded 1,050¢/bu sale, 60 bu/ac ceiling, receivables, NAV | `canola.json#base_price/#yield_ceiling`; `settledLotPriceCents`; `marketing-contracts.ts#settleDueCollections`; `scoring.ts#scoreFarmRun` | source-verified |
| Paid hive changes realised yield via live path | `agronomy.ts` effectiveHiveCount → `bees.ts#pollinationFactor` → `phenology.ts` biological yield; `crop-completion-harvest.ts#harvestPollinationValueFactor`; fee once-keyed in `apiary-booking-fee.ts` | source-verified |
| No legume credit appears in NAV after soybean/alfalfa | no canola key in `crop-zones.ts#LEGUME_N_CREDIT_LB_AC`; harvest credit gated to soybean; `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` contains canola; NAV reads persisted lot/soil | source-verified |
| Two-year rotation interval & pathogen pressure durable across years | `crop-quality.ts#ROTATION_INTERVAL_YEARS.canola = 2`, `#rotationPathogenPressure`; `field-history.ts` four-season bound; harvest summaries retain four crop years | source-verified |
| Guard paths fail safely (early/frozen plant, untrafficable, broken combine, damp self-heating bin) | `soil.ts#isTrafficable`/frost gate, `tillage-policy.ts`, `machinery.ts#machineGrounded`/breakdown, `storage-logistics.ts#siloHeatingRisk`/`market-system.ts` heating loss | source-verified |
| Ledger/scoring/invariants survive tick, phase and year boundary | `ledger.ts#postLedgerEntry`/`#assertLedgerBalanced`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `tick.ts#runTick`, rollover in `facade.ts` | source-verified |
| Fixed-seed 365-day canola run reaches terminal state, profitable-seed check, hive ROI | no canola lens lane in `docs/reference/*`; no runtime probe performed | **not verifiable** |

## Complete trace

- **Registration/availability:** this stage is cross-cutting; no single tool.
- **Handler → engine mutation:** all cost/revenue mutations trace through the
  order/sale/settlement handlers documented in stages 3–12.
- **Scheduler/Night:** `tick.ts#runTick` orders systems; Night finance chain
  (`finance-system.ts#createFinanceSystem`) posts obligations; market Night
  settles storage/collections.
- **Persisted state/invariants:** ledger double-entry, inventory, receivables,
  field history, harvest summaries; invariants guard every tick/year boundary.
- **Observation/alert:** NAV breakdown, payable wall, deadlines, profit levers.
- **Ledger/NAV:** `scoring.ts#scoreFarmRun` reads posted balances; holding and
  forced-liquidation marks both published.
- **Repeatability:** deterministic seeds/streams make replay exact in principle;
  **not demonstrated** for a canola-specific fixed-seed run here.

## Findings

- CN-04 (Low): no paired hive/no-hive economic lane for canola (ROI unmeasured).
- CN-05 (Low): no fixed-seed 365-day canola economics lane; economic viability
  not established.

Neither generic reference profitability nor seed 1 is treated as proof of canola
profitability. Technical support and economic viability are reported separately:
the mechanics are source-verified; the economics are not established.
