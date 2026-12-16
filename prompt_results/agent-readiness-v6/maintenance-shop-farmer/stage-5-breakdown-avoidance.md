# Stage 5 - Breakdown avoidance (wear, hazard, grounded, cold start)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | No new tool; wear, breakdown and grounding are engine/Night behavior behind work orders. |
| Reachable | pass | Active work orders bind machines through the scheduler. |
| Executed | pass | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown` and `#machineGrounded` are live in `src/farmbench/engine/machinery-system.ts#createMachinerySystem`. |
| Effective | pass | Wear subtracts condition (`Math.min(5, ...)` per pass) with weather, overload and mud uplifts; breakdown rolls are seeded; grounded machines pause orders. |
| Observable / recoverable | pass | Breakdown pauses carry a reason and an enabling tool; repair auto-resumes paused orders per the scheduler note. No hidden auto-resume of an unrepaired machine. |
| Settled / durable | pass | Condition and hours persist on `MachineState`; `withRecomputedResale` keeps resale consistent after wear. |
| Repeatable / economical | pass | Deterministic per seed; `realism_v1` adds odometer/lay-up while `standard` keeps the proxy path (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`, `#applyMachineLayUp`, `#MACHINE_LAY_UP_NOTICE`). |

## Trace

- Public path: work-order activation -> scheduler -> machinery Night.
- Handler: `activateOperationWorkOrder` (machine capability verdict) -> `runScheduler`.
- Engine mutation: wear on hours, breakdown hazard from condition/hours, grounding.
- Night caller: `createMachinerySystem`.
- Persisted state: `MachineState.condition`, `engineHours`, `outOfService`, `readyTick`, `mudWorkHours`.
- Observation/alert: machinery condition rows + notices.
- Ledger/NAV: fuel/wear costs post through the scheduler; NAV follows resale value.
- Exact symbols: `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded`, `coldStartFailureRisk`.

## Notes

The prompt's remediation note ("breakdown helpers are live") matches current source. No defect found.
