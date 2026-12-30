# Stage 8 — Repair and parts

**Status: Fully functional (source-verified).** The full, express and yard paths
are all exposed through `repair_machine` with exact schemas; rejection is
non-destructive; restored condition and hours match the quote.

## Pricing and downtime

- `repairPartsDelayDays(partsInStock, peakSeason)`: `0` if in stock, else **5**
  in peak season (days 110–150 and 270–310) or **2** otherwise
  (`src/farmbench/engine/machinery.ts#repairPartsDelayDays`).
- `repairDowntimeDays({ conditionGain, express, partsInStock, peakSeason,
  vendor })`: base **2** for a gain ≤20, **4** otherwise, plus parts delay,
  minus 1 for express, minus 1 for yard, floored at 1.
- `repairQuoteCents(resaleValueCents, conditionGainApplied, express)`:
  `max(1, round(resale * gain / 100))`, ×`REPAIR_EXPRESS_MULTIPLIER = 1.5` for
  express. `dealerRepairQuoteCents` prices on the machine's carrying (realistic
  resale) basis; a leased machine uses the condition basis.
- `machineRepairQuote` returns one record (`machineId`, `partsCents`,
  `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`, `conditionAfter`,
  `valueGainCents`, `netNavCents`). For a yard repair, `labourCents` is half the
  quote and `partsCents` is a caller/stocked part value, so total is roughly half
  cash; dealer repairs are cash only. `partsCents + labourCents` is the exact
  posting.

## The tool surface

- `repairToolEntries` (`src/farmbench/tools/registry/machinery-repair.ts#[…]`):
  `repair_machine` (order 46, domain `machinery`, phase `M/A/E`) with a closed
  TypeBox schema admitting `machineId`, `conditionGain` (1..100, default 20),
  `vendor` (`dealer`|`yard`), `workerId`, `express`.
- Rejections before any write: `UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`,
  `REPAIR_ALREADY_PENDING` (an in-progress repair owns the machine until
  `readyTick`), `NO_OPERATOR`, `OPERATOR_EXHAUSTED` (unemployed/injured/ill/
  fatigue ≥90), `INSUFFICIENT_SKILL` (yard requires skill ≥0.5), plus cash and
  part checks. None of these mutate state.
- Yard path binds a real hand even when `workerId` is omitted (order operator,
  then owner), accrues `REPAIR_YARD_LABOUR_HOURS = 4` crew hours and a skill
  gate; it never skips that cost.
- On success the machine is set `outOfService` with `readyTick =
  readyTickAfterDays(clock.ticks, days)`; completion calls `repairMachine` to
  restore condition and clear out-of-service; an active repair reads
  `pausedWorkOrderIdsForMachine` and resumes that record after the repair
  (rewritten each repair so a stale record cannot resume orders it never paused).
- Ledger: one post on `repairs` / `cash`; the parts leg is an inventory credit.
  `hasLedgerOnceKey` / `postOnceKeyedLedgerEntry`/`repairLedgerOnceKey` prevent a
  retry across hooks from double posting.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `repair_machine` closed schema with dealer/express/yard; exact `vendor` union | source-verified |
| Reachable | repair entry phase `M/A/E`; no prerequisite domain; `repairToolEntries` included via `machineryToolEntries` | source-verified |
| Executed | handler → quote → `applyEffects` post → `outOfService` + `readyTick`; completion restores condition | source-verified |
| Effective | charge matches quote; condition after = min(100, condition+gain); downtime days | source-verified |
| Observable | return echoes `conditionGainApplied`, `conditionAfter`, `resaleBefore/After`, `valueGainCents`, `netNavCents` | source-verified |
| Settled | repairs/cash post once; repair auto-resumes paused orders | source-verified |
| Repeatable | idempotent re-claim refusal; deterministic quotes | source-verified |

## Trace

- `repair_machine` → `machineRepairQuote` → quote-based ledger post →
  `outOfService`, `readyTick`, `repairResumeWorkOrderIds` →
  Night completion → `repairMachine` → resume paused orders → scheduler.
- `shop.openRepairJob` / `completeRepairJob` share `repairQuoteCents` and
  `repairDowntimeDays` and call the same `repairMachine` on completion.

## Residual

- `repairQuoteCents` is exported from `machinery.ts` and re-exported by the
  repair handler. `repairPartsDelayDays` (0/5/2) is the machinery authority; the
  shop's `partsLeadDays` (2/14/7) is a separate, advisory projection — see
  `lat.md/machinery-labor.md`.
