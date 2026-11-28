# Stage 2 — Locking price (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`sign_marketing_contract` and `price_hta` lock forward/deferred-pay/HTA/basis/min-price contracts using engine offer prices, bounded basis/floor, fee bands, capacity/moisture terms and delivery slots with unique IDs.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `sign_marketing_contract` (M/A/E) | `markets.ts#marketsToolEntries` | source-verified |
| `price_hta` (M/A/E) | `markets.ts:495` | source-verified |
| Signing / offer price | `marketing-contracts.ts#signForwardContract:398` / `#forwardOfferPriceCents:382` | source-verified |
| Fee/term bands | `calibrated-finance.ts#FORWARD_TERM_BANDS` / `#CONTRACT_FEE_BANDS` | source-verified |

## Complete trace

- **Public tool/action & schema:** two M/A/E tools; caller basis/floor clamped to published bands.
- **Registration & availability:** `markets.ts#marketsToolEntries`; gated by buyer/crop eligibility and capacity.
- **Handler:** `signForwardContract` writes a `ForwardMarketingContract` with engine-marked price.
- **Engine mutation:** contract record and commitment persist.
- **Scheduler/Night caller:** `settleDueForwardContracts` settles at delivery (stage 4).
- **Persisted state/invariants:** unique contract IDs; bounded basis/floor/fee.
- **Observation/alert:** `get_market_prices` and contract status expose terms.
- **Ledger/NAV settlement:** no cash at signing; receivable at delivery.
- **Exact source symbols:** `marketing-contracts.ts#signForwardContract/#forwardOfferPriceCents`, `markets.ts#price_hta`.

**No finding.** Caller price overrides are ignored in favor of engine marks.
