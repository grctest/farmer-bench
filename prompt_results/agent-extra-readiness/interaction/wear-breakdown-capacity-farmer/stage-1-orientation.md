# Stage 1: Orientation

`get_machinery_status` and `get_action_capacity` must show condition, hours,
`outOfService` and fleet-derived slots.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Machinery tool entries (tools/registry/machinery.ts:685-749) |
| Reachable | Pass | Registered machinery domain tools |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Status maps persisted machine fields |
| Observable | Pass | `condition`, `engineHours`, `outOfService`, `grounded`, `readyTick`, `partsStatus`, `repairTimeDays` (688-716) |
| Settled | Pass | Read-only |
| Repeatable | Pass | Phase `*` |

## Trace

- Tool/schema: `get_machinery_status`, `get_action_capacity`.
- Registration/availability: machinery registry.
- Handler: maps `state.machinery.machines` into a status view
  (machinery.ts:685-749).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: machine fields validated by
  `assertMachineInstallSeam` and foundation invariants
  (engine/state/invariants.ts:123; invariants-foundation.ts:321).
- Observation/alert: grounded and out-of-service flags, low fuel reserve
  (machinery.ts:705, 731-733).
- Ledger/NAV: read-only.
- Source symbol: `get_machinery_status` in
  `src/farmbench/tools/registry/machinery.ts`.
- Evidence class: source-verified.

## Notes

The status view exposes everything the later stages depend on, including repair
time and parts status.
