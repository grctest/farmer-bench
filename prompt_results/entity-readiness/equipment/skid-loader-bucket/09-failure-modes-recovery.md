# Stage 9 — Failure modes and recovery

**Verdict: Partially functional (source-verified).** Evidence class:
`source-verified`.

## Enumeration

| Failure | Refusal / outcome | Recoverable path | Evidence |
|---|---|---|---|
| Missing attachment | `start_work_order operation=construct structureId=…` with `requiredAttachmentId: 'skid_loader_bucket'` → at activation `IMPLEMENT_INCOMPATIBLE` + `enablingTool: 'configure_machine'`; unknown/never-bought attachment id → `UNKNOWN_MACHINE` / `IMPLEMENT_INCOMPATIBLE` | buy the bucket / attach it, then re-activate | source-verified |
| Mismatched job | bucket bound to `harvest`/`spray`/`till` → `IMPLEMENT_INCOMPATIBLE` ("configured implement cannot perform …") or `NO_CAPABLE_EQUIPMENT`; blade used for `dig` when `subTask` supplied → `WRONG_ATTACHMENT`; note the wrong-attachment path is only reachable via `operation`/`subTask` (SLB-H1) | bind the correct attachment / change operation | source-verified |
| Grounded site | machine condition < 40 → `MACHINE_GROUNDED` notice + order paused (`machine grounded — service required`); `machineGrounded` also blocks `resolveFleetBinding` with `MACHINE_OUT_OF_SERVICE`, `enablingTool: 'repair_machine'`; frozen soil pauses the construct order (`FROZEN_GROUND`) | `repair_machine` / `schedule_maintenance` then re-activate or `resume_work_order` | source-verified |
| Empty tank | `fuelBurnAgainstReserve` marks dry; order paused (`machine refuel — tank dry`); `machineFuelBurnL` = 5 L/h; reserve floor 5 L | `refuel` (or `refuel_machine` alias if registered) then resume | source-verified |
| Breakdown | `rollBreakdown` → `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`; order paused (`machine breakdown`); `MACHINE_BREAKDOWN` notice; breakdown spill recorded | `repair_machine` (dealer/yard/express) after ready tick; `pausedWorkOrderIdsForMachine` resumes | source-verified |
| Cold start | `coldStartFailureRisk` 0.25 when freezing and `winterDiesel === false`; raises breakdown probability and `coldStartRiskPct`; `machine:cold_start` alert names `refuel`; no discrete `COLD_START_REFUSAL` code (SLB-L5) | `refuel` with winter diesel sets `winterDiesel: true`/risk 0; `lay_up_machine` removes exposure | source-verified |
| Lien-blocked sale | `sell_machine`/auction → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien` then `release_lien` (`lienSaleGuard`); `leased` → `LEASED_MACHINE`; bound order → `MACHINE_IN_USE` + `cancel_work_order` | pay off / release lien, cancel order, or wait for lease expiry | source-verified |
| Lay-up without shelter | `lay_up_machine` → `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `INSUFFICIENT_FUNDS`; Night auto lay-up posts `NO_COVERED_SHED` once | build/repair a machine shed or free capacity; `unlay_machine` to reverse | source-verified |

## Non-destructive check

Every rejection above returns the **unchanged** state with a structured code and
a data payload naming the blocker and enabling tool (except the capability
refusal missing `enablingTool`, SLB-L4). The scheduler pauses rather than
drops the order, and paused orders surface in `assetWatch`.

## Findings

- **SLB-L5** (Low) — no cold-start refusal code.
- **SLB-L4** (Low) — one capability refusal lacks a `enablingTool`.
