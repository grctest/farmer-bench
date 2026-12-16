# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact), `lat.md/validity.md#Calibration and performance`.

## What works

- Age/condition value lands in the scored NAV through `collectRawSums` machinery, and in cash through the auction/sale tools, so a fixed-seed 365-day run that repairs and sells shows both an NAV and a cash effect.
- Validity does not gate these helpers as advisory-only: `evaluateValidityGates` consumes the calibration bands (`CALIBRATION_BANDS`) and the machinery resale basis is not on an advisory list; the published machinery-vs-quote split is disclosed in `lat.md/scoring.md` rather than silently hidden.
- The committed reference year (`docs/reference/scripted-year-baseline.json`) records an unprofitable result on all three seeds, which is consistent with machinery resale being loss-making on a worn fleet rather than a value mint.

## What is broken

No settlement defect. The mixed age basis of stage 5 is the only value-flow inaccuracy.

## Fix

Stage 5 fix; optionally add a calibration band for the machinery resale basis so a basis drift is caught by V8 rather than only by prose.
