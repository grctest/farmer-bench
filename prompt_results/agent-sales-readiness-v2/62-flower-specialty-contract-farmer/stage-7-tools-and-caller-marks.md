# Stage 7 - Tools and caller marks

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets-specialty.ts#specialtyMarketToolEntries` (368), ignored-mark list (`:1364-1378`), price handling (`:1256`, `:1323-1325`), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#contractFallbackPriceCents`.

## What works

- The specialty tools (sign, file document, get terms, sell/deliver, reserve slot) are registered and routed through the dispatcher.
- A caller price (`priceCentsPerUnit`) is ignored and echoed; caller identity marks (`passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged/Required`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved`, `malting`, `discountCents` for florist) are all echoed as ignored.
- Payable is capped by `settledLotPriceCents` (graded engine quote), with `contractFallbackPriceCents` as the fallback - a failed lot cannot settle above the engine quote or escape the failed-lot discount.

## What is broken

No defect: caller marks never become authority.

## Fix

None.
