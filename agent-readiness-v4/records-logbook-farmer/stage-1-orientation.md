# Stage 1 — Orientation

The agent must see coverage scores, entries due and filing deadlines through `get_records_status` and observations.

## Intended behavior

`lat.md/compliance-trade#Records and logbooks` and `lat.md/information-programs#Programs` describe visible coverage gaps and deadline notices before an inspection samples them.

## What works now (source-verified)

- `recordsDue`, `operationsLogCoverage` and `operationsLogAlerts` (`src/farmbench/engine/operations-log.ts`) are real reads; gap alerts reach `buildObservation` (`src/farmbench/engine/observe.ts:914` area).
- `get_records_status` is registered and returns coverage/due state (v3 probe-confirmed).

## What is broken or missing now

- **RL-6:** `namedDeadlines` has no `compliance_filing` entries, so fixed filing dates are invisible.
- **RL-10:** the provider-facing schema omits the handler's `limit` argument.

## Exact fixes

1. Push fixed-due-day filing deadlines with `enablingTool:'file_report'`; add `limit` to `get_records_status` schema.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
