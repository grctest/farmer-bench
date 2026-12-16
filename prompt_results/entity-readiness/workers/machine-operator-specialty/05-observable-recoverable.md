# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specific refusals | `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY` with enabling tools (prompt note) | source-verified |
| Observable hours/condition | `get_upkeep`, machinery status (`lat.md/machinery-labor.md`) | source-verified (documented) |
| Non-destructive | refused orders stay queued/paused | source-verified |

## Trace

- Tool: `get_action_capacity`, `get_upkeep`
- Observation: machine status
- Symbols: `machineGrounded`
- Class: source-verified

## Assessment

Pass.
