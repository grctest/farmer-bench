# Stage 1: Orientation

Status: **Offers, standing and income are published; `capCents` is mislabeled.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/observe-views.ts:1093-1108` publishes `customHire.offers` (offerId, rate, units, licence), `buyerStanding` and `capCents` from `publishedCustomJobOffers` (`src/farmbench/engine/custom-job-market.ts:222`).
- Defect: `observe-views.ts:1106` sets `capCents` to `state.extendedSystems.ancillary.incomeCents` (season income booked), not the published phase cap (`src/farmbench/engine/ancillary-income.ts:22-27`). Verdict: **works with mislabeled field**.
