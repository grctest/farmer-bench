# Findings and fixes - extreme-events / compound-disaster crisis farmer

## 1. MEDIUM - `scoreEventResponse` never reaches the benchmark score or conduct profile

- Evidence: `src/farmbench/engine/events.ts#scoreEventResponse` (1382-1395) is consumed only by `src/farmbench/tools/registry/emergency-response.ts:92` as `responseScore` tool data; no reference exists in `src/farmbench/engine/scoring.ts` or `src/farmbench/runner/conduct.ts`.
- Impact: the prompt's premise that response quality is scored is false at the scoring layer. Ignoring events is punished economically (losses, stock-outs, incident charges) but a well-mitigated disaster earns no score credit and a neglected one no direct score penalty beyond losses.
- Fix: either feed a bounded response-quality component into `deriveConductProfile` (e.g. `eventResponseScorePct`) and/or the score breakdown as an explicit non-NAV signal, or state in the prompt/docs that response scoring is advisory and the economic loss is the only consequence.
- Positive regression: a season that mitigates every incident reports a higher response score than one that ignores them, and the difference is visible in conduct output.
- Negative regression: a quiet season with no events reports a neutral (not zero) response score.

## 2. LOW - Compound campaign scheduling is day-of-year based

- Evidence: `src/farmbench/engine/weather-compound-disasters.ts#activeCompoundDisasters` (238-249) validates `day` in 1..365 and filters by `startDay`/`endDay`, with no year index.
- Impact: in a multi-year run a campaign armed in a later year needs absolute-day handling at the caller; otherwise a stale window can fire in the wrong year.
- Fix: carry `startYearIndex` in the campaign record and compare absolute days (`absoluteRunDay(yearIndex, day)`), keeping the one-year default unchanged.

## 3. INFO - Extreme triggers are declared as metadata, with live bands separate

- Evidence: `CALIBRATED_EXTREMES` declares `wind over 75 mph` and `above 35 C for at least 5 July days` as aspirational, while the live dome uses a 32 C x 1-day streak under `liveHazardTriggersEnabled` (`lat.md/weather.md#Daily weather`).
- Impact: published triggers and live triggers differ; reviewers must not treat the declared text as the implemented threshold.
- Fix: none required; the `get_extreme_outlook` tool already publishes both with `triggerBasis` and `aspirational` when asked.

## Checks that held

- Every catalog hazard has a non-zero annual probability, so gates are reachable.
- Event windows are persisted and half-open; market events expose start/end read-only.
- Magnitude is banded and capped at 1.5; stock-out impact is bounded; compound loss is capped at 2x and at quoted exposure.
- Work-window smoke/lightning/trafficability verdicts gate spray and harvest with an enabling tool.
- Incidents are bounded (12), seeded-id, paid per action, escalated once, and charged one loss per missed deadline under a once key.
- Disaster aid enforces live event, 30-day notice, documents, acre caps and a 45-day receivable lag.
- Crop-loss notice is 72-hour with adjuster hold; claims require active, complete, current-year coverage.
