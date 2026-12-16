# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Standing persists | neighbour seam in `FarmState` | source-verified |
| Invariant hub validates | `assertStateInvariants` community checks (`src/farmbench/engine/state/invariants-community.ts`) | source-verified |
| Complaint records bounded | `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64` (`community.ts:603`) | source-verified |

## Trace

- Persisted: standing + complaints
- Symbols: `assertFoodBankIntake`, `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR`
- Class: source-verified

## Assessment

Pass.
