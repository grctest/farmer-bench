# 03 — Submission (prompt §3.3)

Question: does `createForecastSubmission` accept a price forecast with an
interval and persist it with live callers? **Evidence: source-verified.**

- Engine: `engine/marketing-plan.ts:303#createForecastSubmission` validates
  id/date (target ≥ today, `:324-328`), finite value, price subject+positive,
  per-variable ranges — returns `ForecastSubmission`. **Its input type has
  no `p10`/`p90`** (`:303-311`): an engine-direct caller silently loses the
  interval.
- Tool (live path): `submit_forecast` (`tools/registry/info-economy.ts:1067`)
  reads `p10`/`p90` (`:1139-1146`), validates finite + `p10 ≤ p90`
  (`:1147-1160`), builds the base submission (`:1163`), then spreads the
  interval onto the stored record (`:1172-1178`). Persistence: appended to
  `infoNetwork.forecastSubmissions` capped at
  `FORECAST_SUBMISSION_LIMIT` 500 (`:1186-1189`, `marketing-plan.ts:39`) and
  mirrored to `state.forecasts` via `toForecastRecordState`
  (`info-records.ts:148`, interval dropped there — see 01).
- No cost/hour charge: submission is free and phase-`*`, so spamming 500
  price forecasts/day is unpriced (bounded only by the 500 cap evicting
  oldest). Ids are engine-generated (`FC-<year>-<day>-<n>`, `:1164`) —
  caller cannot forge a collision-prone id.
- Validation holes at the tool layer: interval bounds are not checked
  against the point value (value may sit outside [p10,p90]), price intervals
  may be ≤0, and `createForecastSubmission`'s range checks don't apply to
  the spread interval. Coverage scoring (04) tolerates this, but a nonsense
  interval scores as a legitimate miss/hit.

**Works** via the tool: price + interval persist and are scored (04).
**Gaps.** Engine API drops intervals (F-07-5 Low); interval sanity limited
(F-07-5); free-unbounded submission volume (Info).
Registry chain: `info-economy` entries aggregated in `tools/registry.ts`;
schema generated/closed with `p10`/`p90` as COMMON keys
(`input-schema-fallbacks.ts:926-927`).
