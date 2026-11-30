# Gate 08 — Valued and refused correctly (barley)

Gate statement: every malting and feed outlet consumes the same protein, moisture, germination and DON truth with no caller-label upgrade.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale schema carries lot id, not free grade | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Contract mode enforced | `src/farmbench/engine/timing-curves.ts#contractSettlementMode` |
| Handler | Sale resolves persisted lot | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Malting quality forces feed outside 9–12.5% or on DON risk | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `#MALTING_PROTEIN_BAND_PCT` |
| Scheduler/Night caller | Stored quality already downgraded lot | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Protein, moisture, DON risk persist | Lot state |
| Observation/alert | Pre-sale risk warns of feed-only | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Fallback at 0.8, feed discount 40c, premium 150c only for true malting | `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents`, `#MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `#MALTING_PREMIUM_CENTS_PER_BU` |
| Buyer/disposal gate | Discounts → settlement at coop, elevator, feed mill | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents` |
| Ledger/NAV settlement | Ticket posts once | Settlement ticket path |
| Gap | Germination/DON lot-level refusal table incomplete across outlets | MISSING — germination/DON refusal matrix for all three buyers |

Verdict: Partially functional
Evidence class: source-verified
