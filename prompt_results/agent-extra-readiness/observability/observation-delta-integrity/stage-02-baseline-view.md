# Stage 2 - Baseline view

Capture the before observation; are counts, cash, debt and NAV present?

## Contract

`lat.md/tools.md#Observations`: the observation exposes farm truth, bounded
notice slices with `noticeCount`/`noticesDropped`, and NAV follows the
terminal-basis rule.

## What the source shows (verified)

- `get_observation` returns the full `Observation` on the first call:
  `LAST_PROJECTED_OBSERVATION` has no entry, so `observationDelta(null, ...)`
  returns `current` unchanged (`src/farmbench/engine/observe.ts:4008-4018`;
  baseline map at `src/farmbench/runner/dispatcher-transcript.ts:40-41,93-95`).
- The baseline carries: `fieldCount`, `workOrderCount`, `noticeCount`,
  `notices`, `noticesDropped` (`src/farmbench/engine/observe.ts:2312-2314,
  3683-3686`), and `finance.{cashCents, debtCents, operatingLineCents,
  navCents}` (`observe.ts:2384-2394,3692-3700`).
- `navCents` is always populated by `buildObservation`
  (`terminalNavCents(state, bankrupt ? 'bankrupt' : 'completed')`,
  `observe.ts:3697-3699`), with a caller override through
  `ObservationOptions.navCents` (`observe.ts:2886-2901`).
- The observation is cached by state identity and options
  (`lat.md/runner-internals.md#Observation and result caching`;
  `observe.ts:699-757`), so a repeated read of the same state is the same view.

## Note

The stored baseline is the **projected** observation, not the raw one
(`dispatcher-transcript.ts:91-95`). That matters for OD-03: a delta against a
projected baseline mixes view noise into the change set.

## Verdict

**All baseline fields present.**
