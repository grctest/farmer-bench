# Stage 5 — Alerts

## Stage verdict

Partially functional. Pending and overdue AI alerts are generated from persisted protocols and reach observation; enabling follow-ups and non-destructive rejection codes exist, but the status tool reports only a count and the calving-date alert path misses assisted pregnancies (source-verified; runtime not re-probed).

## Scope

Trace pending/overdue AI alerts, enabling follow-ups, failure recovery and status persistence.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_advanced_reproduction_status` phase `*` at `src/farmbench/tools/registry/advanced-reproduction.ts:82-106`. | source-verified |
| Provider schema / fallback / aliases | Read-only, no required args; `herdId` fallback present but unused. | source-verified |
| Dispatcher validation | `validateToolArgs` closed fallback; read-only path. | source-verified |
| Handler | `advancedReproductionToolEntries` read invoke projects `advancedReproductionAlerts(state).length`. | source-verified |
| Engine mutation | None; `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` (:357-383) derives `repro:{protocol.id}` with `medium` before due and `high` when `now > due`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/observe-views.ts:1779` spreads these alerts into `buildObservation`; Night completion consumes them via `advanceReproductionNight`. | source-verified |
| Persisted state / invariants | Alert state is derived, not stored; protocol records bounded by `invariants-extra.ts:455-478`. | source-verified |
| Observation | `get_observation` and `get_advanced_reproduction_status`; sibling due-work alerts in `src/farmbench/engine/observe-alerts.ts`. | source-verified |
| Ledger / NAV / scoring | No posting; alerts only steer tool calls. | source-verified |

## Positive path

An open protocol with `aiDay` in the future produces a `medium` alert; once overdue it becomes `high` with an `(overdue)` message so the agent sees the slip.

## Negative / guard path

Completed protocols produce no alert; booked protocols with failed AI still complete once and cannot be re-run, so recovery is a new protocol rather than a replay.

## Citations

`src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts` (:357-383); `src/farmbench/engine/observe-views.ts:1779`; `src/farmbench/tools/registry/advanced-reproduction.ts:82-106`.

## Stage findings

- **AR-05 — Medium (stage 1/6):** `get_advanced_reproduction_status` publishes a pending count but no `nextAction`/`calvingDue` for assisted pregnancies; alerts never name `schedule_sync_protocol` as a recovery tool after a failed cycle.
