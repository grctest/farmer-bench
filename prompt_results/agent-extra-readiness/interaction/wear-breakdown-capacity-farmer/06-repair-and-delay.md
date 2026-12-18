# Stage 6 — Repair and delay

**Question.** Do `repairQuoteCents`/`repairPartsDelayDays` charge and withhold the
slot for the modeled downtime, and do paused orders resume on repair?

**Docs consulted.** `lat.md/machinery-labor.md#Machinery wear` (one
`machineRepairQuote` record; "partsCents + labourCents is exactly the repairs-account
debit `repair_machine` posts"; "a repair rewrites the list ... and ... resumes exactly
that record"), `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`
(SHOP_PARTS lead times, bay throughput, "machine is marked outOfService until
readyTick"), `lat.md/scheduler.md#Carry-over and resume`.

## What works (source-verified)

- `src/farmbench/engine/machinery.ts#machineRepairQuote` (lines 1129–1172) is the
  single quote authority. It composes:
  - `repairPartsDelayDays` (997–1003: stocked 0, peak 5, otherwise 2) →
    `repairDowntimeDays` (1011–1039) → `days`;
  - `repairQuoteCents` (1042–1054, base = resale × gain / 100, express ×1.5) via
    `dealerRepairQuoteCents` (1062–1072) → `labourCents` (dealer) /
    `labourCents = quote/2 + partsCents` (yard);
  - `totalCents = partsCents + labourCents`, `vendor`, and
    `resumeWorkOrderIds`.
  **All helpers have live callers:** `repairPartsDelayDays` ← `repairDowntimeDays`
  (line 1035) ← `machineRepairQuote` ← `machinery-system.ts#createMachinerySystem`
  (line 488) and `tools/registry/machinery-repair.ts#repair_machine` (line 309) and
  `engine/shop.ts#openRepairJob` (line 337). `repairQuoteCents` ←
  `dealerRepairQuoteCents`/`machineRepairQuote`/`machineMaintenanceCostCents`
  (line 255) and `shop.ts` (346); its "published" call in `machinery-repair.ts`
  (line 337) is audit-only, but the charged quote is the same authority.
- `repair_machine` (`tools/registry/machinery-repair.ts`, order 46) charges the
  ledger once: `postOnceKeyedLedgerEntry` (lines 415–441) debits `repairs`
  `quote.totalCents`, credits `cash` `quote.labourCents` and `inventory`
  `quote.partsCents`, keyed by `repairLedgerOnceKey(machineId, workshopJobId +
  condition + gain)`. Replay returns `ALREADY_SETTLED` (lines 328–334, 442–448).
  It stamps `outOfService: true` and `readyTick: readyTickAfterDays(ticks,
  downtimeDays)` (line 372) so the slot is withheld for the quoted downtime, and
  persists `repairResumeWorkOrderIds` from `pausedWorkOrderIdsForMachine` (line 303,
  386). This is the "delay binds slots and quote charges ledger" guarantee, live.
- `manage_shop` (`tools/registry/shop.ts#shopToolEntries`, order 112.1) exposes
  `due`/`order`/`open`/`complete`/`upgrade`/`status`. `engine/shop.ts#openRepairJob`
  (lines 325–422) checks bay hours and on-hand parts, prices with the same
  `repairDowntimeDays`/`repairQuoteCents`, pays via `pay`, and stamps
  `outOfService` + `readyTick`. `completeRepairJob` (425–455) calls the same
  `repairMachine` and clears the out-of-service seam after `readyDay`.
- Return-to-service dispatch is live: `machinery-system.ts#completeReadyRepairs`
  (lines 1049–1120, called line 269 every tick) clears `outOfService` at `readyTick`
  and resumes exactly `repairResumeWorkOrderIds`; the scheduler's repaired-machine
  recovery (lines 1868–1909) covers shop repairs / breakdown reasons.

## What is broken or missing for the agent

- **F4 (Low) — four disclosed lead-time authorities can disagree.** `lat.md/machinery-labor.md#Shop,
  parts and preventive maintenance` publishes `partsLeadDays` 2/14/7,
  `repairPartsDelayDays` 0/5/2, `SHOP_PARTS` 1–5 and `FALLBACK_LEAD_TIME_DAYS`
  0/14/28; source confirms them in `calibration.ts#partsLeadDays`,
  `machinery.ts#repairPartsDelayDays`/`#FALLBACK_LEAD_TIME_DAYS`, `shop.ts#SHOP_PARTS`.
  Only `repairPartsDelayDays` (inside `machineRepairQuote`) binds the slot;
  `partsLeadDays`/`partsLeadTimeExposure` remain advisory (the docs say so). An agent
  comparing shop status to the published quote can see two different delay numbers
  for the same repair. This is a disclosure/consistency gap, not a broken settlement.
- Shop `openRepairJob` does not set `repairResumeWorkOrderIds`, so a `manage_shop`
  repair of a machine with a paused order relies on the scheduler's
  `pausedReason === 'machine breakdown'` recovery rather than the explicit
  resume-list path. It works for breakdown pauses; other pause reasons still need
  `resume_work_order`. Minor.

## How to fix

- Publish, next to each lead-time surface, which authority is settlement-binding
  (`machineRepairQuote.days`) and mark the others `settlementInput: false`, or
  converge the advisory `partsLeadDays`/`SHOP_PARTS` display behind the one quote
  resolver so an agent never sees conflicting downtime for the same job.
- Optionally have `shop.ts#openRepairJob` capture
  `pausedWorkOrderIdsForMachine` into a `repairResumeWorkOrderIds` seam so the shop
  path uses the same explicit resume mechanism as `repair_machine`.

**Verdict for this stage:** WORKING. Quote and delay share one authority, charge the
ledger once, withhold the slot and resume paused orders → F4 is the only residual.
