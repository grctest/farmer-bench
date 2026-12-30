# Best and worst working conditions and assignment.

## Scope

Good conditions are a serviceable machine in good condition, a matched header, adequate fuel above the 5 L reserve, a trafficable field and a qualified, rested operator on a standing duty. Worst conditions are a grounded machine below condition 40, a cold-start or winter lay-up state, mud, a mismatched header, low fuel, low skill or an operator already at capacity. Verify the assignment path reads `SPECIALTY_FOR_OPERATION`, machine condition, weather and worker state before binding, and that assigning under bad conditions is rejected or penalised rather than silently accepted.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `manage_work_order`/create tools | source-verified | Pass |
| Reachable | `scheduler/machine-capability.ts#machineCapabilityVerdict` called pre-bind/activation | source-verified | Pass |
| Executed | scheduler `createSchedulerSystem` dispatch binds qualified operator + capable machine on each tick | source-verified | Pass |
| Effective | `MACHINE_OUT_OF_SERVICE` (grounded), `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `IMPLEMENT_INCOMPATIBLE` refusals | source-verified | Pass |
| Observable | `observe-views.ts#workOrderGateView` publishes `machineHoursUntilService`, `machineServiceDue`, `operatorQualified`; `observe-alerts.ts` condition alerts | source-verified | Pass |
| Settled | refusal returns pre-mutation state (no fuel/wear charged) | source-verified | Pass |

## Trace

Good conditions: serviceable machine (condition ≥ 40, not laid up, not overdue
service), matched header (`machinery.ts#headerCoversCrop`), fuel above
`FUEL_TANK_RESERVE_L` (5 L), trafficable field, rested qualified operator on a
standing duty. Worst conditions: grounded (`machineGrounded` condition < 40),
cold start (`coldStartFailureRisk`), lay-up (`machineLaidUpForYear`), mud /
untrafficable (`isTrafficable` + `workWindowGateForOrder`), mismatched header,
low fuel, skill < 0.6, or operator at 1.5× shift / fatigue ≥ 90.

`operatorQualifiedForOperation` re-checks `workerAvailable`, daily shift cap,
`FIELD_WORK_MIN_SKILL`, `SPECIALTY_FOR_OPERATION`, specialty minSkill,
delegated spend authority, CDL and `equipmentOperationSafetyGate`. The
machine-capability verdict is shared between the tool handler and scheduler
dispatch, so an assignment under a bad condition is rejected with a specific
code and an enabling tool, not silently accepted.

## Outcome

**Functional (source-verified).** Bad conditions are refused with actionable
codes/enabling tools rather than silently accepted.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
