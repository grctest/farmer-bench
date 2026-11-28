# The forward HTA min-price farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** All contract variants (`forward`, `deferred_pay`, `hta`, `basis`, `min_price`) persist and settle through a live Night path; signing fees and shortfall buybacks post to cash/payables, and moisture gates excuse or reject lots. Open caveats: an HTA "locked" price is re-graded at delivery, variant/fee discovery relies on tools rather than `buildObservation`, caller terms are clamped rather than rejected, and no committed four-variant reference case exists.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `marketing-channels#Forward contracts and collections`, `events-markets#Contracts and futures`, `finance#Ledger`, `enterprise-economics#Chains and sale paths`, `tools#Observations`. Persona: fixed seed `--seed 1`, sign one of each variant, watch pricing type, deliver conforming and moisture-failing grain, try a caller price.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model and no dispatcher run; no runtime cash delta claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Offers/variants visible via `get_market_offers` and `get_contract_terms`, not a dedicated observation slice. |
| 2. Signing | [stage-2-signing.md](stage-2-signing.md) | `sign_marketing_contract` persists all variants. |
| 3. Fees | [stage-3-fees.md](stage-3-fees.md) | Min-price fee charged at signing; premium embedded in offer price. |
| 4. Variant pricing | [stage-4-variant-pricing.md](stage-4-variant-pricing.md) | HTA lock is read at settlement but grade-adjusted at delivery. |
| 5. Moisture gates | [stage-5-moisture-gates.md](stage-5-moisture-gates.md) | Severe safety rejects and contract-spec rejects are live. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Night path posts cash/receivables via `sellSpotLot`. |
| 7. Shortfall | [stage-7-shortfall.md](stage-7-shortfall.md) | Real buyback payable and cash debit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/receivable effect; no variant reference case. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes and partially-resolved note. |

## Cross-cutting source facts (source-verified)

- `signForwardContract` (`engine/marketing-contracts.ts:398`) via `sign_marketing_contract` (`tools/registry/markets.ts:454`).
- `settleDueForwardContracts` (`marketing-contracts.ts:754`) live on Night (`engine/market-system.ts:322`); `settleDueCollections` (`:310`) live at `:944`.
- `priceHtaContract` (`marketing-contracts.ts:700`) via `price_hta` (`tools/registry/markets.ts:503`); `contractPricingType` (`engine/markets.ts:142-146`) used at `:1028`.
- Constants `FORWARD_PREMIUM_BPS = 450` (`:129`), `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`:131`), `MIN_PRICE_FEE_BPS = 150` (`:134`); bands `FORWARD_TERM_BANDS`/`CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-60`).
- Reads: `get_market_offers` (`tools/registry/observe.ts:1549`), `get_contract_terms` (`tools/registry/quotes.ts:642`).
