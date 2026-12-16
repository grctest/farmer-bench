# Stage 2 - Wait-or-go (trafficability gate, override, resume)

Verdict: **Partially functional** - one gate per path, no shared authority; override unbounded. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field`, `harvest_field`, `spray_field`, `start_work_order`, `activate_work_order` registered once. |
| Reachable | pass | Requires field, machine/operator or queue. |
| Executed | pass | The work-order path computes `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)` (`src/farmbench/tools/registry-work-orders.ts:655`), so spray/harvest/outdoor share that booking gate.
| Effective | **partial** | Other paths check independently: `src/farmbench/tools/registry/machinery/hire-contractor.ts:311` (till only), `src/farmbench/engine/coop-system.ts:881` and `:1112`, and `src/farmbench/tools/registry/field-work.ts:195` (plant). There is no single shared gate function; a new operation must remember to call one of them (CT-01). |
| Observable / recoverable | pass | Refusal returns the code, day, restart delay and enabling tool; the order can be paused and resumed. |
| Settled / durable | pass | The override is persisted on the order and read at activation (`registry-work-order-activation.ts:986`) and by the machinery wear pass (`machinery-system.ts:286,354-355`), so mud wear and fuel are actually priced.
| Repeatable / economical | **partial** | `trafficOverride: true` requires no capability or disclosure prerequisite; any agent can force work on any field (CT-02), though the mud penalty is a real economic brake.

## Trace

- Tool: `start_work_order`, `activate_work_order`, field-work creation.
- Engine: `isTrafficable`, `workWindowGateForOrder`, `workWindowOperationForOrder`, `workOrderFuelBurnL`.
- Persisted state: `order.trafficOverride`.
- Observation/alert: field status reason.
- Ledger/NAV: extra mud wear/fuel.
- Exact symbols as above.

## Notes

CT-01/CT-02 in findings-and-fixes.md.
