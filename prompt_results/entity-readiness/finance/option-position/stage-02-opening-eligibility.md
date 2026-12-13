# Stage 2 - Opening and eligibility

Verdict: **Pass** (source-verified). `open_option` validates everything, charges premium (and short margin) plus an exchange fee once, requires sufficient cash, and assigns a unique id.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Position id validated and unique | `advanced-systems.ts#open_option`: 1-64 visible chars, existing id -> `VALIDATION_ERROR` with `open_option` | source-verified | Pass |
| Contract exists and strike valid | catalog lookup + `validateStrike` | source-verified | Pass |
| Quantity positive | `requirePositiveQuantity` in `options.ts#openOptionPosition` | source-verified | Pass |
| Expiry series bounded | `optionContractExpirySeries` + listed-series check | source-verified | Pass |
| Premium posted once | long: `marketing` debit / `cash` credit; short: cash debit / marketing credit | source-verified | Pass |
| Short margin posted | `margin` debit / cash credit for `optionMarginCents` | source-verified | Pass |
| Exchange fee | `#exchangeFeeCents(underlying * quantity)` | source-verified | Pass |
| Insufficient cash refused | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, before any posting | source-verified | Pass |
| Caller price/exercise ignored | `ignoredArgs`: sale price keys, `floorPriceCentsPerUnit`, `volatilityPct`, `exercise` | source-verified | Pass |
| Rejected opening posts nothing | validation branches return the input state | source-verified | Pass |

## Trace

`open_option` -> validation -> `openOptionPosition` -> ledger premium/margin/fee -> `state.options.positions` -> Night mark.

## Gaps

None.
