# Input supplier stage 3: standing and effect

| Item | Evidence | Class |
| --- | --- | --- |
| Baseline `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:71` | source-verified |
| `reputationBand` | `src/farmbench/engine/reputation.ts:99` | source-verified |
| `reputationPriceMultiplier` | `src/farmbench/engine/reputation.ts:109` | source-verified |
| `reputationTermsMultiplier` | `src/farmbench/engine/reputation.ts:115` | source-verified |
| Service-fee multiplier `2 - price` | `src/farmbench/engine/reputation.ts:127` | source-verified |
| `adjustReputation` writer | `src/farmbench/engine/reputation.ts:205` | source-verified |
| Availability scales with standing | `src/farmbench/engine/input-market.ts:176` | source-verified |
| Quote applies service-fee multiplier | `src/farmbench/engine/input-market.ts:688` and `:797` | source-verified |
| Caller cannot supply score | `placeInputOrder` reads state only | source-verified |

## Trace

- Public tool/action: `order_input` (and `cancel_input_order`).
- Registration/availability: order tool in the input domain; `get_reputation` phase `*`.
- Handler: `placeInputOrder` / `cancelInputOrder`.
- Engine mutation: `recordInputSupplierStanding` updates `state.reputation.counterparties`.
- Scheduler/Night caller: `deliverDueInputOrders` runs on Morning.
- Persisted state/invariants: reputation graph validated by `assertReputation` (`src/farmbench/engine/state/invariants-community.ts:196`).
- Observation/alert: `order_input` response returns `supplierStandingKey`, `supplierStandingScore`, `supplierStandingPriceMultiplier`, `supplierStandingDelta` (`src/farmbench/engine/input-market.ts:991`); `inputMarketObservation` reports seed shortage (`src/farmbench/engine/input-market.ts:1570`).
- Ledger/NAV settlement: prepaid expense debit / cash credit (`src/farmbench/engine/input-market.ts:920`); inventory on delivery (`:1076`).
- Evidence class: source-verified.

At neutral 50 the service-fee multiplier is exactly 1.0, so published prices are unchanged. Verdict: **fully functional**; the only weakness is that availability's `reputation` parameter is a 0..1 fraction, not the 0..100 score (INS-03).
