# Stage 2 - Bunch revenue by grade

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Grade ladder | `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65` | `engine/grade-discounts.ts:58-64` | source-verified |
| Persisted grade | `persistedFlowerSaleGrade` prefers stamped lot grade then snapshot, floors to cull | `engine/flower-quality.ts:240-252` | source-verified |
| Sale price | `settledLotPriceCents` with persisted grade and market quote | `engine/market-sale-paths.ts`; `engine/flower-enterprise.ts:352-361` | source-verified |
| Florist settlement | `settleFloristDemand` takes saleable bunches, prices per lot grade | `flower-enterprise.ts:300-370` | source-verified |
| Caller price | `settle_florist_demand` lists `priceCents`/`price` in `ignoredArgs` | `tools/registry/diversification.ts:620-626` | source-verified |
| Specialty florist outlet | programme-scoped, persisted grade accepted set | `tools/registry/markets-specialty.ts:1083-1139` | source-verified |
| Generic channel | flower cooling gate, grade acceptance | `tools/registry/market-channels.ts:699-715` | source-verified |

## Trace

Grade ordering is strict (a > b > c > cull) and the discount table is monotone. Sale grade is read from persisted lot/quality state, not a caller label. Florist settlement prices each taken bunch through `settledLotPriceCents` using its effective grade, so a Night decay downgrade reaches cash. A cull lot is refused by the florist path (`QUALITY_REFUSED`) and routed to paid disposal.

## Gap

The demand cap (stage 6) is not checked in the generic channel or the specialty florist outlet, so bunch revenue can be realized beyond the seeded demand through those outlets.

## Verdict

**Partially functional.** Grade-priced, caller-proof revenue exists; demand-capped revenue does not hold at every outlet.
