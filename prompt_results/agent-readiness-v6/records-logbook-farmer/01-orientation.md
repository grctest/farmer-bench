# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

Before an audit samples the farm, the agent can read what evidence exists and what is due: `get_records_status` (coverage %, retained entries, due list), `get_observation` (records alerts and other notices), and `get_upcoming_obligations` (cash payables and named deadlines in a horizon). All three are read-only, phase-free and state-derived.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_records_status` | `src/farmbench/tools/registry/records.ts#recordsToolEntries` (`records.ts:57`), domain `documents`, phase `*`, `readOnly: true` | source-verified |
| Exposed | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Exposed | `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts` (`finance.ts:1010`), phase `*`, `readOnly: true` | source-verified |
| Reachable | any phase, no prerequisite | read-only handlers, no `available` predicate on records/obligations | source-verified |
| Executed | reads persisted state | `operationsLogCoverage`, `recordsDue` (`operations-log.ts:143`, `:180`); `upcomingObligationItems` (`finance.ts:1050`); `buildObservation` | source-verified |
| Effective | coverage is a bounded 0..100 share | denominator = last 120 completed recordable orders, numerator excludes due (`operations-log.ts:287-310`) | source-verified |
| Effective | due list is truthful to work-order state | `allDueRecords` (`:256-284`) | source-verified |
| Observable | alerts surface due work | `operationsLogAlerts` (`:313-323`) consumed by `buildObservation` | source-verified |
| Settled | n/a | no mutation | source-verified |
| Repeatable | pure reads | same state → same output | source-verified |
| Runtime | full season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Coverage is 100 when nothing recordable completed | `operations-log.ts:296-297` | source-verified |
| Due list is capped at 12 alerts | `MAX_DUE_RECORD_ALERTS` (`operations-log.ts:17`), `recordsDue` (`:286-288`) | source-verified |
| Obligation horizon is bounded 1..365 and validated | `get_upcoming_obligations` invoke (`finance.ts:1040-1049`) | source-verified |
| Obligations exclude receivables/prepaid by contract | tool description (`finance.ts:1017-1021`); item builder `upcomingObligationItems` | source-verified (builder not fully enumerated) |
| Observation includes records gaps | `operationsLogAlerts` in `buildObservation` (`observe.ts`) | source-verified (call exists) |

## Gaps

- `get_records_status` always returns the last 20 log entries regardless of `limit`; `limit` only bounds the due list (`records.ts:70-90`). Minor readout drift, not counted as a finding.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
