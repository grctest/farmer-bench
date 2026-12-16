# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_elevator_matrix`, `get_machinery_status`, `get_inventory`, `get_observation` |
| Observation/alert | receiving capacity per destination, buyer basis/standing, delivery-window miss notices, truck service/fuel alerts, wet-holding lot alerts |
| Recovery action | named tools (`schedule_delivery`, `haul_load`, `settle_elevator`, `repair_machine`, `refuel`) |
| Buyer/disposal gate | standing visible before sale |
| Ledger/NAV | read-only |
| Exact source symbol | `tools/registry/logistics.ts#rankHaulDestinations` |
| Evidence class | source-verified |

**Verdict: PASS.**
