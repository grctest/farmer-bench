# Stage 5 - Fee bands

Does `CONTRACT_FEE_BANDS` apply real, expiry-aware fees that reach cash?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Fee bands exist | `CONTRACT_FEE_BANDS` `src/farmbench/engine/calibrated-finance.ts:37-45` | source-verified | Pass |
| Bands cover futures/options | comment `calibrated-finance.ts:31-35` says they are out of scope | source-verified | **Fail** |
| Bands are expiry-aware | keys are HTA/basis/min-price/deferred-pay only `:38-44` | source-verified | Fail |
| Futures tools charge any fee | `src/farmbench/tools/registry/markets.ts:1047-1188`, `:1191-1265`; `advanced-systems.ts:1186-1330` | source-verified | Fail |
| Contract fee bands reach cash elsewhere | `src/farmbench/engine/marketing-contracts.ts:1497`, `:1563` | source-verified | Pass (forward-family only) |

## Trace

- `CONTRACT_FEE_BANDS` is consumed by `htaRollFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, basis/min-price helpers and deferred-pay storage (`calibrated-finance.ts:58-120`).
- `buy_futures`, `close_position`, `roll_futures` and `deposit_futures_margin` post only margin and P&L; no commission line.
- The margin path posts `margin`/`cash`; the settlement path posts `cash`/`margin`/`marketing`/`other_income`/`accounts_payable`.

## What works

Forward-family contract fees are calibrated and posted. The option premium/margin percentages are catalog values with register entries (`options-average-premium-pct`, `options-average-margin-pct`).

## What is broken

No futures or option exchange/clearing fee exists, expiry-aware or otherwise, so the carry round trip has no friction. The prompt's stage is a genuine gap.

## How to fix

Add `futuresPerContract` and `optionPerContract` bands, charge them in the open/close/roll/settle handlers (balanced against `cash` and a fees account), and register the constants as provisional with calibration bands.
