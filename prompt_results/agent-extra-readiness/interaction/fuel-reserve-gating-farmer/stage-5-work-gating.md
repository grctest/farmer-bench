# Stage 5: Work gating

A work order must not bind and run with an empty tank; the scheduler must pause
until refuel.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `activate_work_order`, `get_work_order_resume` |
| Reachable | Pass | Activation capability check (scheduler/machine-capability.ts:285-315) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | `FUEL_EMPTY` / `FUEL_REQUIRED` refusal |
| Observable | Pass | Codes carry `reserveL` and `enablingTool: 'refuel'` |
| Settled | Pass | Dry pass pauses the order (machinery-system.ts:514-520) |
| Repeatable | Pass | Each activation re-checks |

## Trace

- Tool/schema: work-order activation.
- Registration/availability: machinery capability module.
- Handler: fuel checks at machine-capability.ts:285-315.
- Engine mutation: refusal returns unchanged state; a dry mid-pass writes the
  reduced tank and pauses.
- Scheduler/Night caller: `runScheduler` activation loop.
- Persisted state/invariants: work-order status and paused reason.
- Observation/alert: `FUEL_EMPTY` with `enablingTool: 'refuel'` (289-299);
  pause text in observe-views.
- Ledger/NAV: none at refusal.
- Source symbols: `machineCapability`, `fuelBurnAgainstReserve`.
- Evidence class: source-verified.

## Notes

Winter grade is a second gate: summer diesel cannot cold-start a machine
(machine-capability.ts:266-284). Both refusals tell the agent to `refuel`.
