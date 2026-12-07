# Stage 5: Lay-up

In a freezing season, `MACHINE_LAY_UP_NOTICE` and its cost must post in a
standard season.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Night pass and `lay_up_machine` tool |
| Reachable | Pass | `applyMachineLayUp` live in machinery Night pass |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Posts `MACHINE_LAY_UP_COST_CENTS` (machinery-system.ts:2457-2474) |
| Observable | Pass | Notice `MACHINE_LAID_UP` (2503-2512); tool notice (machinery-logistics.ts:1570) |
| Settled | Pass | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex` persisted |
| Repeatable | Pass | Once per year via `layUpProtectionActive` (2350-2361) |

## Trace

- Tool/schema: `lay_up_machine` (tools/registry/machinery-logistics.ts:1520-1613).
- Registration/availability: machinery registry.
- Handler: `applyMachineLayUp` (machinery-system.ts:2404).
- Engine mutation: marks machines laid up, stamps shed id, posts 8,500c
  repairs/cash.
- Scheduler/Night caller: machinery Night pass; capacity excludes laid-up
  machines for the year (`machineLaidUpForYear`, machinery.ts:716-721;
  capacity.ts:360).
- Persisted state/invariants: lay-up structure reference checked
  (invariants.ts:720-730).
- Observation/alert: notice plus status `laidUp`.
- Ledger/NAV: 8,500c storage prep debit repairs / credit cash.
- Source symbol: `MACHINE_LAY_UP_NOTICE` in
  `src/farmbench/engine/machinery-system.ts:2321`.
- Evidence class: source-verified.

## Notes

The standard scenario seeds a `machine_shed` (engine/scenario.ts:129), so the
automatic Night path has a valid covered shed. It only runs in the freezing
window (day <= 45 or >= 330, machinery-system.ts:2407), which a 365-day horizon
includes. Without an intact shed the pass emits `NO_COVERED_SHED` and charges
nothing (2428-2441), recorded as 11-F2.
