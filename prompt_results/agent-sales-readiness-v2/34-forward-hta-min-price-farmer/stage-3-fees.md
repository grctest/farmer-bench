# Stage 3 — Fees

The agent expects `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` to be charged rather than displayed, and roll/cancel fees to come from the calibrated band. **Ready in current source:** all of these constants now have live production callers and post real cash; the v1 fee-bypass findings are closed.

## What works

- `forwardOfferPriceCents` (`src/farmbench/engine/marketing-contracts.ts:340-354`) applies `FORWARD_PREMIUM_BPS = 450` (`:88`) to the market quote; `signForwardContract` charges a min-price signing fee capped by the published 150 bps (`:557-589`, using `MIN_PRICE_FEE_BPS` at `:93,562,648`) with a balanced ledger posting.
- `contractRollOutcome` (`:1272-1321`) uses `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`:4`, roll-band midpoint) and ignores out-of-band overrides with `ignoredFeeOverride` (`:1289-1308`); `contractCancelOutcome` (`:1338-1391`) uses the calibrated shortfall-cancellation band (`:1355-1375`).
- Tools pass a fee only when positive (`src/farmbench/tools/registry/advanced-systems.ts:931-939,1071-1079`), so omitting the argument applies the engine band; both tools post the resulting net to cash (`:947-...`, `:1087-...`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- `contractFeeBandMenu()` (`marketing-contracts.ts:51-84`) is engine-only; no read tool surfaces the bands, so the agent cannot predict the fee it will be charged (F-02, stage 1).
- The min-price fee is `min(premium+service, 150 bps of price)` and floored at 1 cent (`marketing-contracts.ts:560-564`); without a read of the calibrated inputs the charge is opaque.

## How to fix

1. Expose `contractFeeBandMenu()` and the min-price fee formula through the observation/tool surface.
2. Add regression tests that an omitted roll/cancel fee debits the band midpoint and that an out-of-band override is reported in `ignoredFeeOverride`.

## Evidence

Source-verified: `marketing-contracts.ts:4,51-84,88,93,340-354,557-589,1272-1321,1338-1391`; `advanced-systems.ts:931-939,1071-1079`; `calibrated-finance.ts:37-56`. Fixed-seed probe unavailable (F-07). [[lat.md/validity#Calibration and performance]]
