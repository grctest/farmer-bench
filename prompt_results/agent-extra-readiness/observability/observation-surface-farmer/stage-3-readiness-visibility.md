# Stage 3: Readiness visibility

Do herd and crew readiness values reach the observation, or stay only in state?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| readiness block in observation | Pass | `observe.ts:2426-2429`, `3468-3477` | source-verified |
| crew rows from employed workers | Pass | `observe-views.ts:2940-3130` | source-verified |
| herd-care rows from `careStatus` | Pass | `observe-views.ts:3131-3187` | source-verified |
| herd due day derived | Pass | `observe.ts:2770-2819` | source-verified |
| blocked capability alternatives | **Fail** | fields declared `observe.ts:1241-1242,1366-1367`; no producer anywhere | source-verified |

## Stage trace

- Tool/schema: `CrewReadinessObservation` (`observe.ts:1193`), `HerdCareObservation` (`observe.ts:1349`).
- Handler: `crewReadiness` and `herdCare` are built in `buildObservationContext` (`observe-views.ts:2940,3131`) and wrapped by `herdCareWithDueDay` (`observe.ts:3476`).
- Engine mutation: none.
- Scheduler/Night caller: readiness reads scheduler and care state; it does not drive the Night tick.
- Persisted state/invariants: read-only.
- Observation/alert: `enablingTool` is set to `husbandry_task` for herds (`observe-views.ts:3184`) and `manage_workforce` for standing duties (`observe-views.ts:3091`).
- Ledger/NAV: not applicable.

**Defect:** `HerdCareObservation.blockedCapabilities/alternatives` and `CrewReadinessObservation.blockedCapabilities/alternatives` (and `Observation.owner.blockedCapabilities/alternatives`) are declared but never assigned. A blocked capability therefore never surfaces an alternative path. See `findings-and-fixes.md` OS-01.

**Stage verdict: partially functional.**
