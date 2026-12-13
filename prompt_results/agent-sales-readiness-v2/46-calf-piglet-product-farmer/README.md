# 46 - The calf-piglet-product farmer

Narrow sales lens: **catalog product coverage for young stock**. This audit traces whether a weaned calf or piglet can be turned into a catalog product lot and sold through the public tool surface, with the value settling to cash, receivables, NAV or buyer standing.

## Verdict

**PASS WITH FINDINGS** - the young-stock product loop is exposed and settles through `sell_product`; catalog coverage for `beef-calf` and `piglet` is complete in current source. One Medium mapping asymmetry and two Low caller/observability issues remain.

- Technical result: `wean` records weaned head, `process_livestock` creates a graded product lot, and `sellLivestockProduct` prices the lot from catalog + persisted grade, rejects caller prices, and posts cash or receivables with book-value reclassification.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized for this batch. Runtime not re-probed.

## Resolved premise

The prompt's premise ("beef-calf exists but no piglet product") is stale in current source:

- `beef-calf` is a livestock product at 150,000 cents/head and `piglet` at 5,000 cents/head, both unit `head` (`src/farmbench/catalog/data/products/livestock.json:114-145`).
- Both map to a herd species: `beef-calf -> beef_cow_calf`, `piglet -> swine` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`).
- `gradeMultiplier` is not decorative, but for young stock the grade reaches settlement through `settledLotPriceCents` and the canonical `GRADE_DISCOUNTS` table, not through a direct `gradeMultiplier` call (see stage 4).

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Catalog lookup | [stage-2-catalog-lookup.md](stage-2-catalog-lookup.md) |
| 3 Species mapping | [stage-3-species-mapping.md](stage-3-species-mapping.md) |
| 4 Grade outcome | [stage-4-grade-outcome.md](stage-4-grade-outcome.md) |
| 5 Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) |
| 6 Animal mutation | [stage-6-animal-mutation.md](stage-6-animal-mutation.md) |
| 7 Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Design docs used

`lat.md/livestock.md` (herds, detail levels, sale gate), `lat.md/catalog-domains.md` (product manifest and validation), `lat.md/enterprise-economics.md` (chains and sale paths), `README.md`.
