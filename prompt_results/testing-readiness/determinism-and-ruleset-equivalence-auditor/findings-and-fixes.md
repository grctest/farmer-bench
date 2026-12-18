# Findings and fixes - determinism and ruleset-equivalence auditor

Ranked by severity. Resolved prior leads are noted once and not re-reported.

## 1. LOW - Two orderings use locale-sensitive `localeCompare` instead of the canonical code-unit comparator

- Evidence: `src/farmbench/runner/dispatcher.ts:640`
  (`phaseLocks.sort((left, right) => left.tool.localeCompare(right.tool))`) and
  `src/farmbench/engine/finance-system.ts:71`
  (`state.inventory` lots sorted by `left.id.localeCompare(right.id)` before
  summing the inventory carry charge).
- Why it matters: neither reaches `FarmState` today - the dispatcher list is
  telemetry, and the carry total is an order-independent integer sum - but
  `compareCodeUnits` exists precisely so no ordered surface depends on host
  locale. A future change that hashes or short-circuits on these orders would
  inherit a locale dependency silently.
- Fix: replace both with `compareCodeUnits` from `src/farmbench/core/canonical.ts`.
- Positive regression: set `LC_ALL=tr_TR.UTF-8`, sort ids containing `I`/`i`,
  and assert the same order as under `C`.
- Negative regression: a genuinely locale-collated display list is unaffected
  because it stays outside hashed paths.

## 2. INFO - Session entry stamps `marketRhythm`, so raw and session state hashes differ

- Evidence: `src/farmbench/runner/dispatcher.ts:418-423` (`createSession` calls
  `enableMarketRhythm` when absent and records `marketRhythmEnabledBy`), and
  runtime probe: raw 4-phase state `a7083315...70df94d` vs session 4-phase state
  `de4976ff...e9e792`; after removing `extendedSystems.marketRhythm` both hash
  to `a7083315...70df94d`.
- Why it matters: an auditor comparing a raw `createRun` replay with a
  session-driven replay would report a false divergence. It is intentional and
  documented (`lat.md/design-decisions.md#Immutable state`).
- Fix: none in code. Compare like entry paths, or strip the disclosed stamp
  before comparing.

## 3. INFO - Base weather is year-blind, so day N of every crop year draws identical weather

- Evidence: `src/farmbench/engine/weather.ts#dailyWeather` (line 419) takes
  `(seed, day, regime)` with no `yearIndex`; draws are
  `uniform(seed,'weather',day,'day',k)`. Only regime shifts
  (`climateRegimeForYear`, line 1034) differ by year.
- Why it matters: a multi-year run replays the same within-year weather pattern
  every year for a seed. Within-year determinism is unaffected, but multi-year
  strategy comparisons are more correlated than they appear.
- Fix: thread `yearIndex` into the weather coordinate (e.g.
  `day + yearIndex * 365`) when multi-year weather independence is wanted; this
  is a deliberate hash-changing decision, so it needs a golden review.

## 4. INFO - Golden canary covers 24 ticks, not a full year

- Evidence: `lat.md/testing.md#Golden runs` records that full-year shards were
  removed for runtime cost; long-horizon drift rests on nightly double-runs,
  property suites and the reference-year artifact.
- Why it matters: a determinism regression after tick 24 is not caught by the
  golden canary alone.
- Fix: none required; keep the reference-year check in the release chain and do
  not treat the 24-tick canary as full-year coverage.

## Resolved prior lead

- `lat.md/public-api.md#Versioning` now states `0.1.1` for `VERSION` and
  `ENGINE_VERSION`, matching `src/farmbench/version.ts` - resolved, no longer a
  finding.
