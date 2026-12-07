# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the forecast-driven difference landing in
cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

**Verdict: Not functional as a settlement mechanic / Not verifiable for the
365-day outcome.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Cash effect of forecast | none | `src/farmbench/tools/registry/info-economy.ts:1242-1289` (no ledger posting) |
| Receivables | none | same |
| NAV | none | same |
| Buyer standing | none | same |
| Indirect cash | through sale timing at the engine quote | `src/farmbench/engine/markets.ts:763-814` |
| Calibration readout | descriptive | `marketing-plan.ts:465-619` |

## Trace

Submitting a forecast posts no ledger entry and changes no finance, inventory or
reputation field. It adds entries to `info.forecastSubmissions` and
`state.forecasts`. Therefore the forecast cannot itself land in cash, receivables
or NAV. The only economic effect is indirect: a better-timed sale at a market
price that the forecast helped predict.

## What works

- The information loop is coherent: submit, verify, calibrate.
- The indirect timing effect is real because sale price follows the market path.

## What cannot be verified

- The size of any timing advantage at seed 42 over 365 days requires the harness
  (not authorized).
- There is no direct settlement to observe.

## Fix

If a direct effect is intended, bind a verified price forecast to a bounded sale
adjustment or a scoring component; otherwise document the loop as advisory.

## Evidence class

source-verified for the absence of settlement; 365-day outcome not re-probed.
