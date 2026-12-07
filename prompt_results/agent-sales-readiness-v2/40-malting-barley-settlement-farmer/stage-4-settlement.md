# Stage 4 - Settlement

Does `maltingBarleySettlementCents` pay the contract price in spec and the feed price out of spec?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/specialty-contracts.ts:517-539` | source-verified |
| Live caller | `src/farmbench/tools/registry/markets-specialty.ts:1537-1543` | source-verified |
| In-spec | `round(quantity * contractPriceCents)` (`specialty-contracts.ts:534-536`) | source-verified |
| Out-of-spec | `round(quantity * max(0, feedPriceCents - appliedDiscount))` (`:537-538`) | source-verified |
| Discount clamp | `clampSpecialtyDiscountCents(..., perUnit=true)` capped at 40c/bu (`:191-204`) | source-verified |
| Posting | `postSpecialtySettlement` (`markets-specialty.ts:1544-1577`) | source-verified |
| Branch selection | caller `malting`/`contractKind` (F40-01) | source-verified |

## Trace

`maltingBarleySettlementCents` rejects negative quantity and branches on `specsMet`: contract price when true, feed price less the clamped discount when false. The caller computes `specsMet` from the persisted claim, the harvested grade, cumulative quality and (when present) the persisted identity gates (`markets-specialty.ts:1470-1475`). Inventory is consumed and cash posted by `postSpecialtySettlement`.

## Result

Functional arithmetic and posting. The defect is who gets to choose the branch (F40-01), not the price formula.
