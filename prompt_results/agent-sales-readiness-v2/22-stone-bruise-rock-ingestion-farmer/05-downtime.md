# Stage 5 — Downtime

**Question:** verify the resulting downtime consumes field-work days and blocks
work orders.

**Docs:** [[scheduler#Work scheduling#Capacity]],
[[machinery-labor#Machinery, labor, and stores#Machinery wear]],
[[scheduler#Work scheduling#Carry-over and resume]].

## What works

- `src/farmbench/engine/harvest.ts#applyHarvestDowntime` (lines 534–563) sets
  `outOfService: true`, `readyTick = readyTickAfterDays(currentTick, days)`,
  `partsStatus: 'ordered'` and `workshopJobId: ROCK-<readyTick>`.
  `readyTickAfterDays` is `currentTick + days * 4`
  (`machinery.ts`, lines 1195–1203), so two days is eight phase ticks.
- The machine capability verdict refuses an out-of-service unit with
  `MACHINE_OUT_OF_SERVICE` (`src/farmbench/engine/scheduler/machine-capability.ts`,
  lines 123–126; the attachment/header variants at 188, 219–224, 640–645). A
  down combine cannot be bound to new work, which is exactly what the docs
  promise.
- The Night machinery pass clears it automatically once the tick elapses:
  `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (lines
  1049–1076) drops `readyTick`/`partsStatus`/`workshopJobId` and sets
  `outOfService: false`.
- A manual repair during the window is refused with `REPAIR_ALREADY_PENDING`
  (`src/farmbench/tools/registry/machinery-repair.ts`, lines 125–137), so the
  agent cannot pay twice.
- The probe showed `readyTick: 8` (tick 0 + 8) and `outOfService: true` after a
  seed-1 stone-2 harvest, and no downtime when the trap is engaged.

## What is broken or missing

1. **The downtime number is write-only (F5).**
   `rockIngestionDowntimeDays` is written into the harvest report
   (`crop-completion-harvest.ts`, lines 1534–1536) and typed on
   `HarvestReport` (`harvest.ts`, line 182), but no observation, alert or tool
   reads it (grep: only those two occurrences). The agent only sees a machine
   that is `outOfService` with a `readyTick`, with no cause. `get_machine_status`
   derives a generic `downtimeDays` (`machinery-system.ts`, lines 2829–2832) but
   not the rock reason.
2. **No notice or alert.** The harvest posts no `ROCK_INGESTION` notice; the
   combine-settings notice is the only harvest notice
   (`crop-completion-harvest.ts`, lines 1735–1750).
3. **Contractor downtime is not applied at all** (Stage 4, F8/F9): the synthetic
   order's machine id matches nothing.
4. **The downtime is skipped entirely on the default zoned path** (F1), so the
   block never occurs where most agents play.

## Verdict

**WORKS for the mechanism, WEAK for observability.** Downtime really blocks
work and expires; it is invisible except as machine state, and it does not
happen on the default harvest path.

## Fix

- Emit a `ROCK_INGESTION_DOWNTIME` notice listing machine, days and resume tick,
  and read `rockIngestionDowntimeDays` in the machinery observation.
- Repair the zoned path and the contractor machine identity (F1, F9).
