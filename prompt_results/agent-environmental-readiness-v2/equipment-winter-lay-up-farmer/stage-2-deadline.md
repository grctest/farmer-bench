# Stage 2 — Deadline (`isFreezingSeason`)

The freeze threshold must be known early enough to act.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Predicate | Temperature if supplied, else calendar band | `src/farmbench/engine/machinery.ts:1426-1431` |
| Days-until helper | `daysUntilFreezingSeason` | `src/farmbench/engine/machinery.ts:1434-1437` |
| Status exposure | `freezing`, `freezingBasis` in `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:738-740` |
| Deadline exposure | Only in `lay_up_machine` dry-run (`daysUntilFreeze`) | `src/farmbench/tools/registry/machinery-logistics.ts:1500-1511` |
| Night lay-up gate | Calendar-only `isFreezingSeason(clock.day)` | `src/farmbench/engine/machinery-system.ts:2406-2407` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no dedicated forecast tool for lay-up; `lay_up_machine` dry-run returns the countdown.
- **Registration/availability:** always available.
- **Handler:** pure predicate.
- **Engine mutation:** none.
- **Scheduler/Night caller:** the automatic lay-up pass runs from day 1-45 and 330-365 regardless of actual
  temperature, while cold-soak uses temperature.
- **Persisted state/invariants:** none.
- **Observation/alert:** `freezingBasis` distinguishes reading from calendar prior.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/machinery.ts:1426-1437`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** The agent can learn the freeze state from status, but there is no lay-up deadline in
the status payload and no forecast; it must call a mutating tool's dry-run to see `daysUntilFreeze`. The
automatic pass's calendar-only gate also fires on warm days inside the band.
