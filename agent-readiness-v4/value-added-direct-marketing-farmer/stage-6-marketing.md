# Stage 6 — Marketing (v4)

**New caveat (lien guard).** Finished-good sales now refuse lots under a recorded lien: `lienSaleGuard` is checked by `sellFinishedGoodLot`/`sell_product` with code `SALE_REQUIRES_LIEN_RELEASE` (`src/farmbench/tools/registry/markets.ts:19,103-105,478-486,601-605`). An agent must release the lien (`release_lien`) before cash can post. This is a correctness guard, not a regression, but it adds a prerequisite to the sale path.

**Works.** Finished goods settle through `sell_product`/`sell_direct` at line prices (`src/farmbench/tools/registry/markets.ts#sell_product`, `market-channels.ts`), and all direct/CSA/food-hub channels are `channel_type:'direct'` so they accept finished goods (F-01 FIXED). Specialty settlement derives gates from state via `sample_lot` and `specialtyIdentityGates` (`src/farmbench/tools/registry/markets-specialty.ts:454,496,745,771`) and pays `identityPreservedSettlementCents`/failed-lot prices (F-05 mostly fixed). Collections flow through `settleDueCollections` with `FORWARD_PREMIUM_BPS` terms.

**Broken.** `place_limit_order` is still a notice-only no-op returning `OK` with `fillSimulated:false` (`markets.ts:232,267`, F-06). Without a signed programme or persisted identity, caller `passedSpec` still influences specialty settlement (`markets-specialty.ts:861-876`, F-05 residual). `send_to_processing` keeps its misleading name (`markets.ts:893`, F-12).

**Fix.** Return `NOT_SIMULATED` from the limit-order tool; derive specialty gates from state unconditionally; rename the livestock processing tool.
