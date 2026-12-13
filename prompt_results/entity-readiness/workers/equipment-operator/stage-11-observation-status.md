# Stage 11 — Observation, status and the next enabling tool

Status surfaces disclose the operator's role, skill, certifications, specialty, fatigue, hours, wage, no-show risk, calibration and blocked work, and every gate rejection names the next enabling action.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Workforce status | `get_workforce_status` / `manage_workforce` read path (`tools/registry/workforce.ts:37+`) and the labour observation block (`observe.ts`) |
| Capacity/hours | `get_action_capacity` (`tools/registry/scheduler.ts:192-300`) |
| Exposure | `get_worker_exposure` (`tools/registry/labor.ts:2098-2140`) |
| Performance | `get_worker_performance` (`labor-performance.ts:111-160`) |
| Calibration | machine status and `calibrate_equipment` notices (`machinery-system.ts:1329-1350`) |
| No-show risk | `noShowProbFor` (`task-assignments.ts:439-446`) surfaced through the seam readouts |
| Enabling tools | `rest_worker`, `manage_workforce`, `schedule_maintenance`, `refuel`, `delegate_work_order` in rejection data |
| Alerts | `WORKER_INJURY`, `WORKER_QUIT`, `PAYROLL_NOW`, calibration notices |

## Trace

- Public action: status tools.
- Handler: observe view; labour/scheduler registries.
- Engine mutation: none (read path).
- Scheduler/Night: notices.
- Persisted state/invariants: seams, machines.
- Observation/alert: all fields above.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

None. The blocked-work reasons are specific.

## Verdict

**Fully functional.**
