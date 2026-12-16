# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/observe-views.ts` ancillary slice (1829), `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` / `#quoteCustomJob`, `src/farmbench/engine/profit-opportunities.ts:308`.

## What works

The observation sales/enterprise slices point at `record_ancillary_income` with an enabling tool (`observe-views.ts:1829`), and the custom-job market exposes the live offers through `quote_custom_job` (`custom-job-market.ts#quoteCustomJob`), reporting the offer, derived owner hours, contractor buyer standing and whether it was already accepted. Phase and season cap context is returned by the record tool itself (`phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents`).

## What is broken

There is no single read that lists offers, licence state, phase caps and season headroom together before a call; the agent has to join `quote_custom_job` with the record result.

## Fix

Add an ancillary status read (offers + licence + caps + season income) to the observation tail.
