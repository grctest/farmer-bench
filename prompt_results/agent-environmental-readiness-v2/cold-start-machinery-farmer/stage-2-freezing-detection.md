# Stage 2 — Freezing detection (`isFreezingSeason`)

The cold season must be detected and signalled before the agent commits work or storage.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Symbol exists | Yes | `src/farmbench/engine/machinery.ts:1426` |
| Temperature-aware | Yes, when a finite temperature is supplied | `:1427-1429` (`temperatureC < 2`) |
| Calendar fallback | Days `<= 45` or `>= 330` | `:1430` |
| Consumers | machinery wear pass, status tools, fuel-gelling notice, cold exposure, machine capability, TMR/parlor | `src/farmbench/engine/machinery-system.ts:377,2236,2411,2552`; `src/farmbench/tools/registry/machinery.ts:652`; `src/farmbench/tools/registry/machinery-logistics.ts:193`; `src/farmbench/engine/scheduler/machine-capability.ts:270` |
| Deadline helper | `daysUntilFreezingSeason` | `src/farmbench/engine/machinery.ts:1434-1437` |
| Persisted state | None (pure predicate) | |
| Observation | `freezing`, `freezingBasis: 'temperature'|'calendar'`, `winterisation.deadlineDay` | `src/farmbench/tools/registry/machinery.ts:738-740`; `src/farmbench/engine/observe.ts:2285-2293` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no dedicated tool; exposed through `get_machinery_status` and the infrastructure observation.
- **Registration/availability:** always available as an engine helper.
- **Handler:** pure predicate, no mutation.
- **Engine mutation:** none directly; callers use it to gate wear, exposure, notices and dispatch.
- **Scheduler/Night caller:** `createMachinerySystem` uses it in the wear pass; `machineCapabilityVerdict`
  uses it with soil temperature for `COLD_START_REFUSED`.
- **Persisted state/invariants:** none; `daysUntilFreezingSeason` is pure.
- **Observation/alert:** status reports the basis so the agent knows whether the verdict is a real reading or a
  calendar prior.
- **Ledger/NAV:** none.
- **Source symbol file:line:** `src/farmbench/engine/machinery.ts:1426-1437`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** Cold is honestly signalled, with an explicit fallback basis. The opening scenario starts at
day 1 (`src/farmbench/engine/clock.ts:76-78`), so the calendar band (`day <= 45`) makes the cold tech tree
reachable immediately in the fixed setup.
