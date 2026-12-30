# Stage 13 — Profit, invariants and repeatability

**Outcome:** partially verifiable. The accounting, persistence and guard paths exist in
source; **no fixed-seed 365-day corn run was executed**, so neither technical robustness
nor economic viability is proven.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Ticks and four-phase / 365-day clock drive agronomy, markets and settlement | source-verified | `engine/tick.ts#runTick`; `engine/agronomy.ts#createAgronomySystem`; `engine/market-system.ts#createMarketSystem` | pass |
| Corn cost stack wired (seed, N/P/K, lime, crop protection, fuel, drying, freight, insurance, custom work) | source-verified | `catalog/data/products/seed.json` (`seed-corn`, 1 ¢/seed); `engine/fertilizer.ts`; `engine/crop-operations.ts`; `engine/physics.ts#planOperation`; `engine/drying.ts`; `engine/elevator.ts`; `engine/insurance.ts`; `tools/registry/machinery/hire-contractor.ts` | pass |
| Ledger postings single-shot and balanced | source-verified | `engine/ledger.ts#postLedgerEntry`; `engine/agronomy-charges.ts#settleAgronomyCharges`; `engine/elevator.ts#buildSettlementTicket` | pass |
| NAV/scoring includes inventory, land, machinery and liabilities | source-verified | `engine/scoring.ts#scoreFarmRun`; `tools/registry/observability.ts#getNavBreakdown` | pass |
| Continuous-corn penalty, rotation memory and pathogen/weed pressure persist across years | source-verified | `engine/yield.ts#continuousCornFactorForHistory`; `engine/field-history.ts#rotationPenaltyForFieldZone`, `#mergeFieldZoneHistoriesToField`; `engine/soil.ts#advanceWeedSeedbank`; `engine/field-history.ts` (4-season retention) | pass |
| Harvest summary retention/validation across the year boundary | source-verified | `engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `engine/state/invariants.ts#assertStateInvariants` | pass |
| Guard paths fail safely (late planting, untrafficable, broken combine, wet bin) | source-verified | `engine/timing-curves.ts#finalPlantingCoverage`; `engine/soil.ts#isTrafficable`; `engine/harvest.ts#rockIngestionOutcome`; `engine/elevator.ts#assertLotSaleable` | pass |
| Fixed-seed 365-day corn profitability | not verified | no runtime probe performed | not probed |

## End-to-end trace

- **Run loop**: `runTick` advances the four phases; the agronomy, market, machinery and
  climate systems run in order; Night settles storage and obligations.
- **Cash**: `postLedgerEntry` debits inputs/fuel/repairs/contractor/drying/freight and
  credits `crop_sales` on sale; receivables settle through the market system.
- **Inventory**: the graded corn lot is an inventory asset carried at settled value;
  spoilage write-downs are cash-neutral.
- **NAV/scoring**: `scoreFarmRun` values cash, inventory, land, machinery and liabilities.
- **Repeatability**: second corn season accumulates `fieldHistory` → the 5/10/15%
  continuous-corn penalty and rotation/pathogen/weed carryover, so the second season is
  not identical to the first by construction.
- **Guards**: a late planting takes the 0.7 void factor; an untrafficable field blocks
  work; rock ingestion takes the combine out of service for two days; a wet lot is
  rejected at every outlet until dried.

## Economic result

Not computed. Source-derived arithmetic (for illustration only, not a verdict):
seed at 33,500 seeds/ac × 1 ¢/seed ≈ 335 $/ac, and a 200 bu/ac crop at the 4.60 $/bu spot
reference ≈ 920 $/ac gross before fertilizer, lime, protection, fuel, drying, freight
and insurance. This is a catalogue sanity check, not proof that a fixed-seed run is
profitable; the seed, yield and price magnitudes all carry `confidence: low`.
