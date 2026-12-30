# Stage 13 — Profit, invariants and repeatability

**Outcome:** partially functional (source-verified, economics not computed).
The cost/settlement seams exist; a fixed-seed 365-day run was not executed, so
technical support and economic viability are reported separately.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Gross at ceiling: 70 bu/ac × 1,150 ¢/bu = 80,500 ¢/ac; seed ≈ 6,200–8,050 ¢/ac; N 30 lb/ac × 55 ¢/lb = 1,650 ¢/ac | source-verified | `crops/soybean.json`; `catalog/economics.ts#cropEconomicIndicators`; `catalog/data/products/fertilizer.json` | source-derived arithmetic |
| Seed cost (variety flat or 10% floor share), population factor | source-verified | `catalog/economics.ts#seedCostCentsPerAcre`, `#FLOOR_PRICED_SEED_COST_SHARE`; `tools/registry-work-order-planting.ts` | pass |
| P/K, lime, crop protection, fuel, drying, 3 ¢/pt shrink, freight, insurance, custom work all have live cost paths | source-verified | `catalog/economics.ts`; `engine/drying.ts`; `engine/elevator.ts`; `engine/labor-system.ts`; `engine/insurance-engine.ts` | pass |
| Graded sale at 1,150 ¢/bu and receivables/inventory/NAV | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `computeNav` | pass |
| Rotation memory durable across a season boundary: +2% quality and 40 lb/ac N credit | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor`; `engine/field-history.ts#legumePredecessorQualityCredit`; `engine/crop-completion-harvest.ts` credit; `state/invariants.ts#assertStateInvariants` | pass |
| Consecutive soybean raises `rotationPathogenPressure` | source-verified | `engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_INTERVAL_YEARS`, `ROTATION_PATHOGEN_HOST_GROUPS` | pass |
| Guard paths fail safely: late planting (SB-01 coverage gap), untrafficable field, broken combine, wet bin | source-verified | `harvest-gates.ts`; `work-order-planting.ts`; `machinery-system.ts`; `drying.ts`; `market-system.ts` | mostly pass; SB-01 gap |
| Scoring includes crop inventory and liabilities | source-verified | `engine/scoring.ts#scoreFarmRun` (`computeNav` includes inventory, receivables, debt) | pass |
| A fixed-seed 365-day soybean run reaches terminal state | runtime not probed | — | not re-probed |

## End-to-end trace

- **Cost seams**: seed order (`seedCostCents` posting), fertilizer/lime
  (`fertilise_field`/`apply_lime`), protection (`spray_field`), fuel/machine
  hours (`machinePhysicsForOrder`), drying (`dry_batch` + `dryingCostCents`),
  shrink (`wetLotSettlementAdjustment` 3 ¢/pt), freight (`haul_load`), insurance
  (premium at sign-up), custom work (`hire_contractor`).
- **Revenue seams**: harvest lot value → `settledLotPriceCents` → sale outlet
  → ledger `cash`/`crop_sales`; receivables for deferred terms.
- **NAV/scoring**: `computeNav` values inventory at settled basis; net
  position compared to opening via `scoreFarmRun`.
- **Invariants**: `runTick` → `assertSummaryInvariants` every tick and
  `assertStateInvariants` at Night/validate; `facade` validates state on
  create/restore.
- **Repeatability**: field history capped at 4 seasons; rotation quality/N
  credit read the persisted history on the second season.

## Notes

- Economic viability is **not** inferred. At the ceiling the gross is
  80,500 ¢/ac; the catalog's break-even on seed+N alone is
  (8,050 + 1,650) / 1,150 ≈ 8.4 bu/ac, but P/K, lime, protection, fuel,
  drying/shrink, freight, insurance and custom work are not included in that
  number and a second-year rotation result requires a run.
- SB-01 means a default-run second season will not get the calibrated soybean
  planting loss or the day-166 coverage void on zoned fields.

