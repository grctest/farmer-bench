# Stage 1 — Canonical baseline

Capture canonical state for a fixed `--seed 1` before any fidelity transformation is applied.

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Observation is built from engine state | `buildObservation(state, ...)` at `src/farmbench/providers/prompt.ts:518` via `cachedObservation(session.run.state, ...)` | source-verified |
| Fidelity is applied after the observation exists | `applyObservability(rawObservation, ...)` at `src/farmbench/providers/prompt.ts:530` | source-verified |
| `buildObservation` has no fidelity parameter | `ObservationOptions` (`src/farmbench/engine/observe.ts:2500-2517`) has no level/seed field | source-verified |
| Canonical state is the session's `FarmRun.state` | `sessionState()` returns `session.run.state` (`src/farmbench/runner/dispatcher.ts:531-534`) | source-verified |

## Trace

- Tool/schema: not applicable to the baseline capture; reads use `get_observation`.
- Registration/availability: `get_observation` is the read projection routed in `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:71`).
- Handler: `buildObservation` projects fields, herds, work orders, alerts, notices, finance.
- Engine mutation: none; baseline capture is read-only.
- Scheduler/Night caller: none in this stage.
- Persisted state/invariants: `FarmRun.state` is the canonical record; no projection writes back.
- Observation/alert: `Observation` carries `fieldCount`, `workOrderCount`, `noticeCount` (`src/farmbench/engine/observe.ts:1982-1984`) and optional `observability` metadata (`:2493-2497`).
- Ledger/NAV: NAV is read from the run snapshot, not the projection (`navSnapshot(session.run)` at `src/farmbench/providers/prompt.ts:522`).
- Source symbol: `src/farmbench/providers/prompt.ts:518-533`.
- Evidence class: source-verified.

## Result

Pass. The baseline is canonical state projected into an observation; fidelity is a later, separate transform.
