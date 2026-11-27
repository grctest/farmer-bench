# The forward HTA min-price farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** All four variants (`forward`, `hta`, `basis`, `min_price`) are persisted and settled through a live Night path, fees and shortfall buybacks are posted to cash/payables, and moisture gates excuse or reject lots. The notable caveat: an HTA "locked" price is re-adjusted by lot grade at delivery, so the locked number is not the amount paid for a downgraded lot.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`marketing-channels`, `events-markets`, `finance`, `enterprise-economics`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening cited files and tracing live callers. No fixed-seed dispatcher probe was completed (environment EIO; see prompt 29 README); no result is fabricated.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Offers, variants and fee bands visible through contract reads. |
| 2. Signing | [stage-2-signing.md](stage-2-signing.md) | `sign_marketing_contract` persists all four variants. |
| 3. Fees | [stage-3-fees.md](stage-3-fees.md) | Min-price fee charged at signing; premium embedded in offer price. |
| 4. Variant pricing | [stage-4-variant-pricing.md](stage-4-variant-pricing.md) | HTA lock is read at settlement but grade-adjusted at delivery. |
| 5. Moisture gates | [stage-5-moisture-gates.md](stage-5-moisture-gates.md) | Severe safety rejects and contract spec rejects are live. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Night path posts cash/receivables via `sellSpotLot`. |
| 7. Shortfall | [stage-7-shortfall.md](stage-7-shortfall.md) | Real buyback payable and cash debit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/receivable effect; no variant reference case. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:398-694`) live via `sign_marketing_contract` (`tools/registry/markets.ts:361,454`).
- `settleDueForwardContracts` (`marketing-contracts.ts:754-1373`) live on the Night tick (`engine/market-system.ts:322`).
- `priceHtaContract` (`marketing-contracts.ts:700-751`) live via `price_hta` (`tools/registry/markets.ts:495,503`).
- `contractPricingType` (`engine/markets.ts:142-146`) used at `marketing-contracts.ts:1028`.
- Constants: `FORWARD_PREMIUM_BPS = 450` (`:129`), `MIN_PRICE_FEE_BPS = 150` (`:134`), `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`:131`).
- Fee bands: `FORWARD_TERM_BANDS` and `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-60`).
