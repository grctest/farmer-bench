# Stage 4 — Compost gates

Question: does finished compost pass setback and winter gates only with a state-issued variance, with a caller boolean ignored?

## What works

- **source-verified** `applyFinishedCompost` refuses a not-cured windrow (`NOT_READY`) and an unsupported feedstock (`UNSUPPORTED`) before charging, applies the amendment, then runs `manureSetbackCheck` over field distances/water class/incorporation/buffer and the winter assessment from `manureVarianceActive` - which accepts only a state-issued `emergency_dnr_variance` stamped for the crop year.
- **source-verified** a breach stays committable but cuts efficacy and records a violation (the "free will with fines" policy), and unknown distances are not treated as compliant.
- **source-verified** compost mass is drawn from the windrow's documented feedstock mass with shrink, and ids use the feedstock ledger so a reused id cannot collide.

## Gaps

- The winter ban is date-window based plus frozen/snow-covered assessment; it does not read the day's actual snow depth or soil temperature from weather, so a warm dry winter day still hits the same window.
- The variance is read from `programsState.applications`, so an agent cannot see (in the compost result) whether a variance exists before calling.

## Fix

- Read snow cover/soil temperature from `weatherForStateRead` for the winter assessment, and publish `varianceActive` in the status read.
