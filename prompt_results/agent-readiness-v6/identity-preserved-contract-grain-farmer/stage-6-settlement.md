# Stage 6 - Settlement

Verdict: **Fully functional**.

Goal: `settle_specialty_contract` against a real lot, bounded quantity and signed contract; IP premium vs failed-lot discount and malting contract-vs-feed fallback through inventory, cash, receivables and NAV; outlet parity with `sell_spot`, `settle_elevator`, `sell_direct` and the redirect; delivery misses at Night.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Settle tool | `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:811`), `M/A/E` | source-verified |
| IP premium | `identityPreservedSettlementCents` (`specialty-contracts.ts:356`), `ipPremiumCents` (`:227`) capped by `MAX_IP_PREMIUM_CENTS_PER_BU` 500 | source-verified |
| Failed lot | `failedLotPriceCents` (`:331`) at the 40 c/bu discount; ceiling `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` | source-verified |
| Malting | `maltingBarleySettlementCents` (`:498`) pays contract price only on spec, else feed fallback | source-verified |
| Lot identity | requires a real lot id; caller quantity bounded by lot; signed contract checked | source-verified |
| Outlet parity | `sell_spot` -> `sellSpotLot`; `settle_elevator`; `sell_direct`; `cropSaleRedirectFor` (`market-sale-redirect.ts`); all share quality/lien/unit gates and engine pricing | source-verified |
| Delivery misses | `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts`) at Night charges 8 c/bu and docks standing | source-verified |
| NAV | inventory, receivables, obligations in both bases | source-verified |

## Gate Results

All applicable gates pass: settlement is engine-derived, once-keyed, and every outlet enforces the same identity/quality/lien rules.

No findings at this stage.
