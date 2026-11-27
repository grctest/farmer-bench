# Stage 1 — Orientation (herd-work day)

**Stage verdict:** Fully functional.

**Scope:** `manage_herd_work action=status`, `get_herd_status`, `get_welfare_report`, `track_condition`; reading sessions, resistance, fridge temperature/excursions, vaccine efficacy, weights, condition and drench history.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified | M/A/E and `*`. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`sessionId`, `session_id`, `kind`) | source-verified | Aliases exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only status. |
| Handler | `src/farmbench/tools/registry/foundation.ts` (196,240–242,305–308), `src/farmbench/tools/registry/herd-work.ts` | source-verified | `get_herd_status` reads `herdWorkFor`. |
| Engine mutation | `src/farmbench/engine/herd-work.ts#herdWorkFor` (86), `#herdWorkAlerts` | source-verified | Seam reads. |
| Scheduler / Night caller | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, `src/farmbench/engine/labor-system.ts#createLaborSystem` | source-verified | Fridge advances Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | Session state bounded. |
| Observation | `src/farmbench/engine/observe.ts` (243–249), `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1377) | source-verified | `nutrition` slice; fridge in `get_herd_status`. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | No mutation on read. |

## Positive path

`get_herd_status` now exposes `avgWeightKg` with a `weightEstimated` flag and the fridge `tempC`/`excursions` (foundation.ts:240–242,305–308), closing the v4 orientation gap; `manage_herd_work action=status` and the observation nutrition slice name the next session/read.

## Negative / guard path

No negative path blocks a correct agent from reading session/fridge/weight state. `vaccineEfficacy` is consumed in `animal-care.ts:288`, `herd-work.ts:181` and `herd-health-programme.ts:192` through the re-export, so the efficacy read is consistent.

## Findings

None.
