# Stage 4 — Repair jobs — maintenance-shop farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_shop action=open\|complete` | job id, machine, parts | shopToolEntries | `openRepairJob` (`shop.ts:233`) checks parts/bay/cash; `completeRepairJob` (:330) mutates condition once | work-order pause/resume through scheduler | unique job ids, early/duplicate completion rejection | source-verified |
| `repair_machine vendor=dealer\|yard` | vendor, machineId | machinery-repair.ts#repairToolEntries | vendor quote and downtime via `repairDowntimeDays`/`readyTickAfterDays` | returned-to-service tick | out-of-service state observable | source-verified |
| bay hours | constant | `DEFAULT_SHOP_BAY_HOURS` (`shop.ts:35`) | caps `bookedHours + labourHours` at :253 | no upgrade path | no state field | source-verified |

## Complete trace

Both repair routes are registered, gate on parts/bay/cash and use unique job ids; completion idempotency and work-order pause/resume are live. Throughput is capped by a fixed 16-hour constant with no upgrade tool (MSH-08), and the shop-versus-dealer economics use current quote helpers (`repairQuoteCents`, `dealerRepairQuoteCents`). MSH-08 is raised here.

## Findings raised in this stage

- **MSH-08 (Low) — fixed bay hours.**
