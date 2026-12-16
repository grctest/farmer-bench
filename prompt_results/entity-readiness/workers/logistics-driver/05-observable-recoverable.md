# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specific codes | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `NO_CAPABLE_EQUIPMENT` (`crop-haul.ts:371-379`) | source-verified |
| Exemption radius visible | `cdlExemptMiles` published (`src/farmbench/engine/observe-views.ts:4724`) | source-verified |
| Non-destructive | gate returns a verdict before a slot or order exists (`crop-haul.ts:384-450`) | source-verified |

## Trace

- Tool: `get_action_capacity`, `get_worker_performance`
- Observation: haul gate verdict data
- Symbols: `haulLoadGate`
- Class: source-verified

## Assessment

Pass.
