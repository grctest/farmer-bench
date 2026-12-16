# Stage 7 - Profit and boundary

Verdict: **Not established** for apple/grape/peach/cherry; provisional for strawberry.

Goal: reconcile establishment, care, harvest, sale and exit through day 365, proving any bearing-age impossibility arithmetically without claiming dispatcher success or moving the horizon.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Bearing ages | apple 4, grape 3, peach 3, cherry 5 years (`src/farmbench/engine/perennial-blocks.ts:121,137,153,169`); strawberry 1 (`:190`) | source-verified |
| Horizon | `PERENNIAL_RUN_HORIZON_YEARS = 1` (`:110`) from a 365-day scored year | source-verified |
| Arithmetic | `yearsToBearing > horizonYears` for every multi-year profile at establishment, so first harvest is outside the scored year - a proved impossibility, not a runtime claim | source-verified |
| Disclosed | `bearsWithinHorizon` false on the block view; `paybackBeyondHorizon` alert | source-verified |
| NAV inside the horizon | structure basis is carried (`perennialBlockValueCents`), so the block contributes NAV even when it cannot bear | source-verified |
| Strawberry | one-year bearing, provisional `FAST_BEARING_PERENNIAL_PROVISIONAL` yield/price | source-verified |
| Economics | no 365-day run; multi-year fruit prices cannot be realised in one year | not established |

## Gate Results

- Technical support: pass for establish/care/NAV/exit; the yield/sale path is unreachable for multi-year profiles within the horizon.
- Economic: **not established / impossible for multi-year profiles in a single season**. This is the deliberate long-payback dead end the prompt asks to report, not to fix by changing the horizon.

Finding: F17-01 (High).
