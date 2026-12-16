# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `manage_forage status`, `get_field_status`, `get_machinery_status`, `get_observation` |
| Observation/alert | cut window, moisture, combustion, storage capacity, feed cover days, calibration, service, breakdown; `forageAlerts` names enabling tools |
| Recovery action | named (`manage_forage`, `repair_machine`, `calibrate_equipment`, `hire_contractor`) |
| Buyer/disposal gate | block reason published before sale |
| Ledger/NAV | read-only |
| Exact source symbol | `forage.ts#forageAlerts`; `#forageLotSaleBlockReason` |
| Evidence class | source-verified |

**Verdict: PASS.**
