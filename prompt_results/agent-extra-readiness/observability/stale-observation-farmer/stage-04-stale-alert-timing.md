# Stage 4 — Stale alert timing

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — pre-expiry warning and post-expiry staleness both observable..

## What works
- `src/farmbench/engine/imagery.ts#imageryAlerts` (362–378) fires when `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` (=2, line 83) — i.e. **before** expiry. Severity is `medium` pre-expiry and `low` once stale.
- Live caller: `observe-views.ts#buildObservationTail` (2930) folds `imageryAlerts(state)` into `allAlerts`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/imagery.ts#imageryAlerts`, `#IMAGERY_EXPIRY_WARNING_DAYS` -> `engine/observe-views.ts#buildObservationTail`.
- runtime-probed: ordered day 1 (valid to 15); day 14 alert `expires in 1 day(s)` (medium); day 16 alert `is stale` (low), `daysToExpiry: -1`.

## Stage verdict
PASS — pre-expiry warning and post-expiry staleness both observable.
