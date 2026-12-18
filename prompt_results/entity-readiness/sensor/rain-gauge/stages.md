# Stages: rain gauge

Evidence frame: fixed seed `rain-gauge-audit-2026`, `standard` ruleset, canonical default opening, 365-day horizon — **recorded, not executed**. All stage rows are **source-verified**; no runtime probe.

| # | Stage | Public action | Verdict | Governing finding |
|---|---|---|---|---|
| 1 | Catalog identity and acquisition | `buy_sensor` | Partial (canonical path passes; alias gap) | F-05 (Low) |
| 2 | Install and binding | `buy_sensor` → `createInstalledSensor` | Pass | — |
| 3 | Honest error band | `get_sensors`, `scout_field_visit`, `schedule_irrigation` | Partial | F-01, F-02, F-04 |
| 4 | Decision reach | `scout_field_visit`, `schedule_irrigation`, `run_strip_trial`, `get_advice` | Pass | — |
| 5 | Settlement and recurrence | `buy_sensor`, `get_sensors`, `get_nav_breakdown` | Partial | F-03, F-06, F-07 |

Stage detail: [1](stage-1-catalog-identity-and-acquisition.md) · [2](stage-2-install-and-binding.md) · [3](stage-3-honest-error-band.md) · [4](stage-4-decision-reach.md) · [5](stage-5-settlement-and-recurrence.md)
