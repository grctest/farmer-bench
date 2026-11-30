# Stage 3 — Scheduling — maintenance-shop farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| `schedule_maintenance` | `tools/registry/machinery.ts:1551` | M/A/E, machinery gate | `engine/machinery.ts#machineMaintenanceCostCents`, `engine/machinery-system.ts#createMachinerySystem` | real service Night caller posts cost and returns machine to service | completion notices, `shopAlerts` | source-verified |
| `manage_shop action=due` | shop tool | `tools/registry/shop.ts:26` | `engine/shop.ts#maintenanceDue` | due/overdue projection | `hoursUntilService`/`dueInHours` (MSH-05 closed) | source-verified |

## Complete trace

Evening scheduling and due reads are live; service cost preview, cash-failure behavior and completion notices are source-supported. The prior "service Night wiring absent" claim is **RESOLVED** (`createMachinerySystem` calls the service path). No stage-3 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Historical stage analysis above is retained; no runtime probe was run.
