# Stage 8: Evidence and settlement

A fixed-seed year should show slots falling with condition and cost charged,
or the fleet is cosmetic.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Capacity, status and ledger |
| Reachable | Pass | All seams have live callers |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Grounding/out-of-service/laid-up all filtered (capacity.ts:355-377) |
| Observable | Pass | Status and paused-order reasons |
| Settled | Pass | Ledger postings and persisted machine state |
| Repeatable | Pass | Seeded |

## Trace

- Tool/schema: `get_action_capacity`, `get_machinery_status`, `repair_machine`.
- Registration/availability: machinery registry.
- Handler: capacity derivation and machinery Night pass.
- Engine mutation: condition, outOfService, laidUp, readyTick.
- Scheduler/Night caller: `runScheduler` derives capacity once per phase
  (scheduler/index.ts:684-688, 2089).
- Persisted state/invariants: machine and ledger invariants.
- Observation/alert: breakdown pause text (observe-views.ts:3284-3285).
- Ledger/NAV: wear cost, repair cost, lay-up cost.
- Source symbols: `capacityResourcesForState`, `applyMachineWear`,
  `rollBreakdown`, `machineGrounded`.
- Evidence class: source-verified; no runtime transcript.

## Notes

The fleet is not cosmetic: all four mechanisms (wear, grounding, lay-up,
repair downtime) change the derived resource count or the work rate, and all
priced legs reach the ledger. The missing evidence is a fixed-seed run
transcript, which this audit is not authorized to produce.
