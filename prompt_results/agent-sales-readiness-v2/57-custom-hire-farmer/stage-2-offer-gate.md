# Stage 2: Offer gate

Status: **Only listed offers settle; rate/units are from the published seam.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:1887-1933`) stores `custom_offer:<id>:<rate>:<units>:<licence>` keys.
- `record_ancillary_income` (`:1972-2073`) resolves only those keys; unmatched or absent offer -> `NO_OFFER` with `ignoredArgs` for caller `rateCents`/`units` (`:1987-1994,2023-2031,2049-2051`). Verdict: **works**.
