# Stage 4: Breakdown and grounding

`rollBreakdown`/`machineGrounded` must remove a slot, not just set a flag, and
paused orders must resume on repair.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Machinery system breakdown branch |
| Reachable | Pass | `rollBreakdown` live caller machinery-system.ts:487 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | `outOfService: true` at machinery-system.ts:502 |
| Observable | Pass | Order paused with 'machine breakdown' (569); status `outOfService` |
| Settled | Pass | `completeReadyRepairs` clears it at readyTick (1034-1055) |
| Repeatable | Pass | Seeded `uniform` roll (machinery.ts:428-445) |

## Trace

- Tool/schema: internal Night roll.
- Registration/availability: `rollBreakdown` exported
  (public/engine.ts:767).
- Handler: `rollBreakdown` (engine/machinery.ts:428) and `machineGrounded`
  (705).
- Engine mutation: on break, outOfService true, readyTick after 2/5 days,
  parts status (machinery-system.ts:495-512).
- Scheduler/Night caller: machinery Night pass; capacity filter excludes
  `outOfService` (capacity.ts:355-362) and subtracts grounded machines
  (363, 374-377).
- Persisted state/invariants: `readyTick` non-negative
  (invariants-foundation.ts:321-322).
- Observation/alert: paused order message and `get_machinery_status`
  `outOfService`, `readyTick`, `partsStatus`.
- Ledger/NAV: no cost at the break itself; repair posts later.
- Source symbols: `rollBreakdown`, `machineGrounded` in
  `src/farmbench/engine/machinery.ts`.
- Evidence class: source-verified.

## Notes

Grounding is a real capacity removal: `capacityResourcesForState` computes
`serviceable.length - grounded` and filters out `outOfService`
(capacity.ts:355-377). Recovery is time-bound, not a permanent flag.
