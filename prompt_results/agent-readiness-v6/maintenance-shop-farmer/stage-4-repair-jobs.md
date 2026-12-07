# Stage 4 — Repair jobs

Goal: `manage_shop action=open|complete` versus `repair_machine vendor=dealer|yard`;
verify parts/bay/skill/cash gates, quote basis, downtime, out-of-service state, condition
gain, completion idempotency and work-order pause/resume recovery.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `open`/`complete` (`src/farmbench/tools/registry/shop.ts:71-101`); `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:43-47`) |
| Reachable | Pass | machine, bay, part and cash gates each return a specific code (`engine/shop.ts:300-331`) |
| Executed | Pass (source) | `openRepairJob` marks `outOfService` + `readyTick`; `completeRepairJob` calls `repairMachine` (`engine/shop.ts:357-370,423-438`) |
| Effective | Partial | completion applies the real condition gain, but duplicate jobs share one machine |
| Observable | Pass | `shopAlerts` ready/overdue/replacement; `NOT_READY` before the ready day (`engine/shop.ts:417-420`) |
| Settled/durable | Pass (source) | quote posted once at open; completion posts nothing (`engine/shop.ts:370,445`) |
| Repeatable | Partial | `ALREADY_CONTAINED` on a completed job, but no per-machine duplicate guard |

## Trace

- **Tool/schema:** `partId`, `machineId`, `jobId`.
- **Handler:** `shopToolEntries` `open`/`complete`.
- **Engine mutation:** parts decremented (`engine/shop.ts:332-334`), machine
  `outOfService: true`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`
  (`engine/shop.ts:357-369`); completion repairs and clears the flags (`:423-438`).
- **Downtime/quote:** `repairDowntimeDays({conditionGain, express, partsInStock,
  peakSeason, vendor:'yard'})` and `repairQuoteCents(fullConditionValueCents(machine),
  appliedGain, express)` (`engine/shop.ts:317-328`).
- **Idempotency:** `job.complete` guard returns `ALREADY_CONTAINED` (`:416`).
- **Work-order recovery:** repairing a machine auto-resumes paused orders (documented in
  `lat.md/scheduler.md#Crew capacity caveat`).
- **Source symbols:** `openRepairJob`, `completeRepairJob`, `repairToolEntries`.
- **Evidence class:** source-verified.

## Defects

- No guard prevents two open jobs for the same machine; opening a second job charges
  another quote and consumes another part, and completing either clears `outOfService`
  for the machine while the other job is still open (MSH-03).
- A zero-gain job (machine already at 100) still books bay hours, grounds the machine and
  takes the part (MSH-06).

Verdict: **partially functional**. Runtime: not re-probed.
