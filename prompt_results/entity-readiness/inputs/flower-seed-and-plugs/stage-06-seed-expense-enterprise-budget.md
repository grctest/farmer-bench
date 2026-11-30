# Stage — Seed expense and enterprise budget — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| seedCostCentsPerAcre / cropEconomicIndicators source-derived | SV | `catalog/economics.ts#seedCostCentsPerAcre/#cropEconomicIndicators` | PASS |
| grossRevenueCentsPerAcre uses bunch basis for flowers | SV | `catalog/economics.ts#grossRevenueCentsPerAcre; flower-contract.ts` | PASS — not bushel basis |
| provenanceGaps live | SV | `catalog/economics.ts#provenanceGaps` | PASS |
| Single posting reaches NAV | SV | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun/#computeNav` | PASS |

## Complete trace

- **Tool**: Seed input order + plant work order; enterprise budget reads.
- **Schema**: No caller price or unit is accepted into seed expense.
- **Availability**: Priced lot or catalog price, whichever is authoritative for the path.
- **Handler**: Posting through the order/delivery ledger path exactly once.
- **Mutation**: Cash and expense ledger entries persist.
- **Night**: Settlement consume persisted truth in Night scoring.
- **State**: Ledger is the source of truth for scoreFarmRun/computeNav.
- **Observation**: Budget views disclose seed expense cents/acre and provenance gaps.
- **Ledger**: Single entry per order/delivery; no double-post path found.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
