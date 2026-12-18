# Stage 3 — Breach pricing

Question: is there a real financial penalty for continuing?

## What works

- **source-verified** `#priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:285-336`)
  records a `spray_drift` violation, routes into `applySprayDriftComplaints` with the ticket
  multiplier and returns `stopCostHours: 2`.
- **source-verified** `src/farmbench/engine/crop-operations.ts:1246-1302` prices those hours at
  `SPRAY_STOP_HOURLY_COST_CENTS` (1,500, `:129`), posts a balanced
  `crop_protection`/`cash` rebook entry (3,000 cents), updates `finance.cashCents` and emits one
  `SPRAY_STOP_BREACH` notice per order.
- **source-verified** the notice is swept by
  `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations` (`:878-899`) into a
  persisted `spray_stop_breach` violation, so the breach also reaches the inspection lottery
  (`src/farmbench/engine/finance/compliance-night.ts:14-110`).
- **source-verified** a non-breached pass still runs the normal drift-complaint path
  (`src/farmbench/engine/crop-operations.ts:1249-1259`), so both branches are priced.

## Gaps

- **source-verified** the penalty is flat: 2 hours × 1,500 cents regardless of how far over the
  cutoff the pass was or how many acres were sprayed (F3). The documented cap
  `SPRAY_TICKET_REWORK_HOURS_CAP` applies only to the uncalled vague-ticket draw
  (`src/farmbench/engine/spray-ticket-terms.ts:51`, `:220-236`), not to the stop cost
  (`lat.md/compliance-trade.md:37` says otherwise).
- **source-verified** one breach creates two independently fined violations: `spray_drift`
  at settlement and `spray_stop_breach` from the notice, with base fines 7,500 and 6,000
  cents (`src/farmbench/engine/compliance.ts:812-838`; N7).
- **source-verified** the cash penalty is only the rebook debit; the violation fine is
  probabilistic (10 % nightly inspection, escalated by repeats) and the complaint standing
  loss is a separate seeded roll, so the "price" of a breach is not deterministic.

## Fix

- Scale `stopCostHours` by breach magnitude `(observed/cutoff - 1)` and worked acres, capped.
- Record one violation kind per breach event.
- Publish the expected breach price (rebook + fine exposure + standing) in the stop preview.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
