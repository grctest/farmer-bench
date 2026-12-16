# Stage 6 - Observation

## What works (source-verified)

- Herd records publish bedding condition, health, predator-proofing flags and the predation record; alerts surface high observed wildlife pressure with an enabling tool, and the conservation-dog readiness state.
- The event list shows fox raids and wildlife events with dates.
- The control catalogue is readable through `manage_predation`.

## Gaps for an agent

- Seasonal band, introduction multiplier and realized predation loss are not projected as structured fields before/after the loss; the agent sees a band label and a notice (Medium).
- No alert names the peak predator day or an approaching band.

## Fix

Publish `predationRiskPct`, `band`, `nextPeakDay`, `guardProtectionPct` and the last night's structured loss in the herd detail, with an alert at the band's high threshold naming `manage_predation`.

## Verdict

**Functional but under-observable.**
