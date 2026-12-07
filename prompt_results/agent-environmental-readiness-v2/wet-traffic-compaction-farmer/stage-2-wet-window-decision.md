# Stage 2 - Wet-window decision

Do `work-windows` and trafficability gate a heavy pass, so driving a field at field capacity is a real decision with a cost?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Trafficability gate | `workWindowGateForOrder(state, operation, field.trafficable \|\| trafficOverride)` refuses non-OK | `src/farmbench/tools/registry-work-orders.ts:653-669` | source-verified |
| Outdoor/spray/harvest split | `workWindowOperationForOrder` maps till -> `outdoor` | `src/farmbench/engine/work-windows.ts:331-338` | source-verified |
| Closed window surfaced | code + day + restart delay + enabling tool | `src/farmbench/engine/work-windows.ts:304-329` | source-verified |
| Trafficability authority | `isTrafficable` = `soilTrafficabilityReason(soil) === 'trafficable'` | `src/farmbench/engine/soil.ts:677-679` | source-verified |
| Contractor till gate | `!isTrafficable(field.soil)` refuses | `src/farmbench/tools/registry/machinery/hire-contractor.ts:310` | source-verified |
| Co-op gate | till refused when untrafficable | `src/farmbench/engine/coop-system.ts:866,1096` | source-verified |

## Per-stage trace

- **Tool / schema:** every work-order-creating tool (`create_work_order` and the field-work verbs) runs the shared window gate; `manage_work_windows` reads the cached day flags.
- **Registration / availability:** `work-windows` are default-enabled in the current ruleset (`lat.md/environmental-systems.md`, `lat.md/weather.md#Work windows`).
- **Handler:** `createWorkOrderGate` (`registry-work-orders.ts:653`) computes the gate before any order is persisted; non-OK returns the canonical code and does not write an order.
- **Engine mutation:** refused orders mutate nothing. An accepted order is persisted and later settled by `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion`.
- **Scheduler / Night caller:** `advanceWorkWindowNight` caches the next day's smoke/lightning; agronomy writes `field.trafficable` each tick. Both feed the gate.
- **Persisted state / invariants:** `extendedSystems.workWindow.today`; `field.trafficable`.
- **Observation / alert:** `workWindowAlerts` raises smoke/lightning alerts; `assessWorkWindow` returns status/reasons/enabling tool (`install_tile` for trafficability).
- **Ledger / NAV:** none at the gate itself; the avoided wet pass is the economic value.

## Notes

The wet-window decision is genuinely gated: a saturated field is refused for outdoor work (including till) even when the agent wants the pass. The enabling tool for a trafficability refusal is `install_tile`, which is a real improvement path, not a dead end.
