# Stage 1 - Orientation

Read companion identity, age, forage, grazing history, rest, parasites, termination eligibility, herd reserves and field nutrients from public reads.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_intercrop_status` at `src/farmbench/tools/registry/intercropping.ts:132-192`; `get_field_status` and `get_herd_status` are phase `*` reads. |
| Reachable | Pass | No state predicate on `get_intercrop_status`; field and herd reads are opening-state reads. |
| Executed | Pass | Read-only handler calls `coverTerminationReady`, `intercropFactor` and `intercropAlerts`. |
| Effective | Partial | Status exposes companion, age, forage, rest, parasite load, N credit and quality factor; alerts are count-only. |
| Observable/recoverable | Partial | Alerts name `terminate_intercrop`, `graze_cover_crop` or `buy_livestock`, but young companions are advertised for termination before the 30-day gate. |
| Settled/durable | N/A | No mutation or ledger move. |
| Repeatable/economical | N/A | Read-only. |

## Trace

- **Tool/schema:** `get_intercrop_status` (`*`, read-only), `get_field_status` (`*`), `get_herd_status` (`*`). `get_intercrop_status` uses the generated fallback schema; its handler reads no args (`src/farmbench/tools/registry/intercropping.ts:142`).
- **Registration/availability:** `intercroppingToolEntries` order 154 (`src/farmbench/tools/registry/intercropping.ts:132`); no `available` predicate; read-only `get_` entry.
- **Handler:** `get_intercrop_status` filters `state.fields` to fields with `field.intercrop`, computes age from year/day, last-grazing rest days, forage, profile N credit, parasite load from `coverGrazingPaddock`, minimum termination age, `terminationEligible`, `qualityFactor` and `alerts: intercropAlerts(state).length` (`src/farmbench/tools/registry/intercropping.ts:142-190`).
- **Engine mutation:** none. It calls `coverTerminationReady` (`src/farmbench/engine/intercropping.ts:483-496`), `intercropFactor` (`499-512`) and `intercropAlerts` (`515-568`).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads `FieldState.intercrop`, `grazing`, `coverGrazingPaddock`, `forageKgHa`; invariants bound companion id, planted day 1..365 and grazing records to `MAX_GRAZING_RECORDS` (`src/farmbench/engine/state/invariants-extra.ts:503-520`).
- **Observation/alert:** `intercropAlerts` is merged into observation alerts (`src/farmbench/engine/observe-views.ts:3404`); `field:*:cover_ready` is emitted only when `coverTerminationReady` and maps to `terminate_intercrop` (`src/farmbench/engine/observe-alerts.ts:1862-1873`, `3461-3463`). `get_field_status` publishes `coverMix.nextTool = terminate_crop` for a cover-mix stand (`src/farmbench/engine/observe-views.ts:2044-2060`), while `intercropAlerts` names `terminate_intercrop` for the same cover-mix-only case (`src/farmbench/engine/intercropping.ts:531-546`).
- **Ledger/NAV:** none.
- **Evidence class:** source-verified.

## Stage result

Orientation is usable but not fully reconcilable: the compact status omits alert messages, and two public paths disagree on the enabling tool for a cover-mix stand. See IC-60-3 and IC-60-4.
