# 97 Stage 6 — Value-added sales

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**. This stage fails.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Partial | `sell_direct` accepts `processed_*` on direct channels (`finishedPrice` bypass, `market-channels.ts:452,481`); `sell_product` advertises `processed_*` settlement (`markets.ts:733,743-776`) but is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:732-742,760-762`) — hidden on a flower-only farm (VA-11) |
| Reachable | Fail | No production seeding of `processed_*` market prices: `createMarketState` prices only `DEFAULT_PRICE_PROFILES` + crop base prices (`markets.ts:383-423`; `scenario.ts:640-648,779`); no catalog `processed_*` rows (VA-06) |
| Executed | **Fail** | `sellSpotLot` requires a positive authoritative quote: `spotQuoteForLot → marketPrice('processed_bouquet') = 0 → throw UNPRICED_CROP` (`markets.ts:748-762,861-871`). `sell_direct` catches → `INVALID_SALE` (`market-channels.ts:1214-1220`); `sell_product` throws → dispatcher classification (`dispatcher.ts:1600-1619`). Flower-sourced lots additionally hit the bushel-only block in `sell_product` (ornamental `storageQuality` copied at `value-added-processing.ts:845-847`; `bushelOnlyLotBlock` `market-sale-paths.ts:205-226`) |
| Effective | Fail | Committed test proof of the missing seam: `tests/unit/tools/wave-a-value-added.test.ts:60-68` manually seeds `pricesCents.processed_cheese` before any sale can settle — production `createRun` never does |
| Observable | Partial | `get_value_added_status` advertises register `expectedRevenueCents` (`registry/value-added-processing.ts:178-181`) that no outlet pays — misleading (VA-08) |
| Settled/durable | Fail | No sale → no cash posting; finished lots age to spoilage and disposal cost |
| Repeatable/economical | Fail | Second cycle mints more unsellable lots |

Gate parity itself is sound where reached: `finishedGoodSaleGate` (spoiled/traceability/withdrawal, `value-added-processing.ts:433-468`) is consulted by `sell_direct` (:787-805), `sell_product` path (:196-207), specialty settle (`markets-specialty.ts:995-1013`), and the Night market pass (`market-system.ts:1451-1463`); caller prices are echoed ignored. The blocker is upstream: the quote can never be positive.

Findings: VA-07 (Critical), VA-08 (High), VA-11 (Medium), VA-06 (Medium).
