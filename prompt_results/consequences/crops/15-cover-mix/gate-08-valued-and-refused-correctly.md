# Gate 8 — Valued and refused correctly (cover mix)

No outlet can turn the null-price crop into cash; the service credit is the only settlement, but its double-claim watermark and the sale-path refusal branch are unconfirmed callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, donation, diversion, insurance, collateral and forced-sale verbs are reachable for attempted bypass. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No outlet predicate mints value for a null-price crop. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Sale handlers price from catalog `base_price`; `cover_mix` pins it null (committed-artifact). | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | No harvest lot path for `cover_crop` exists in grain handling (`catalog/grain-handling.ts` carries no moisture/sale path for `cover_crop`). | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Scheduler/Night caller | Nightly passes never mint lots; only the service credit posts. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Persisted state | No saleable lot exists; the only persisted economics are the credit watermark and follower-field effects. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Observation/alert | No buyer notices apply; `traceabilityComplete` (prompt-listed) has no confirmed cover-mix caller in this audit. | MISSING — `traceabilityComplete` cover-mix caller |
| Recovery action | Lawful re-work posts the credit once, never a lot. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | GAP: the explicit null-price refusal branch inside `settledLotPriceCents`/`buildSettlementTicket` is unconfirmed; the no-mint claim rests on the null catalog price, not a verified gate. No fallback factor applies (`CONTRACT_FALLBACK_FACTOR` is for discounted crops; `cover_mix` is not in `CONTRACT_DISCOUNTED_CROPS`). | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Ledger/NAV settlement | `soilServiceCreditCents` is the sole cash-equivalent; watermark once-only is caller-unconfirmed (see findings). | `src/farmbench/engine/scoring.ts#soilServiceCreditCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Anti-laundering notes: attempted sale, donation, insurance, collateral and second-credit claims have no verified cash path; none was located that mints value. Year rollover must not re-issue the credit (watermark, unconfirmed caller).

Verdict: Partially functional
Evidence class: source-verified
