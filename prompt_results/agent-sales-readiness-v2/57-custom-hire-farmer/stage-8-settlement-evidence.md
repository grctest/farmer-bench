# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `finance.ts` record handler, `custom-job-market.ts#acceptCustomJob`, `reputation.ts#adjustReputation`, `scoring.ts#scoreFarmRun`.

## What works

Over a 365-day year an agent can accept an offer, perform the bound harvest work, record the income, be capped, be paid into cash, and lose standing for lateness. Cash, `custom_work` income, cost accounts and counterparty reputation all move from persisted state, and the phase/season caps keep the stream from dominating the score. The scripted driver and environmental lenses already call `record_ancillary_income` (`runner/scripted.ts:710`, `:1322`; `lifecycle-drivers-environmental.ts:1505`), so the path is exercised by committed runs.

## What is broken

The caller-declared cost/wage inputs (stage 3) and the advisory dominance guard (stage 6) are the only gaps; the settlement itself lands.

## Fix

See F57-1 and F57-2.
