# Stage 7 - Observation and alerts

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the alert and status surfaces disclose windrow state, due dates, fines and the next enabling tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `manureAlerts` | `manure:cured:<id>` for a cured windrow; `manure:turn_due:<id>` when 7 days have passed and turns < 3; host-facility near-capacity/freeboard, reconciliation and MMP-overdue alerts (`src/farmbench/engine/manure-storage.ts:1168-1279`). All name `manage_manure` or `file_report`. |
| Observation | `manureReadinessObservation` publishes the `mmp` block with penalty and tool and per-facility fill/days-to-full with tool (`src/farmbench/engine/observe.ts:3227-3265`); alerts appended (`observe-views.ts:4411`). |
| Status | `manage_manure status` returns windrow `id`, `feedstockKg`, `turnCount`, `temperatureC`, `cured`, `turnDue` ids, alerts, hauls and MMP cadence (`tools/registry/manure-storage.ts:154-171`). |
| Fines | Overflow fine (host facility) in ledger + notice; MMP late penalty in ledger + notice + alert. |
| Exact symbols | `manureAlerts`, `buildObservation`, `mmpCadenceView`. |

## Trace

1. Alerts derive from persisted windrow and facility state.
2. Turn-due and ready rows point at the same tool that resolves them.
3. MMP alerts include the outstanding years and cents.

## What holds

- State, due state and next tool are disclosed; no caller labels.

## Gaps

- Overflow notice lacks a tool (shared with MNP-CMP-03).

## Finding links

MNP-CMP-03 (Low).
