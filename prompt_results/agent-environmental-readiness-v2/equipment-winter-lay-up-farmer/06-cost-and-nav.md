# Stage 6 — Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

## What works

- **source-verified** both lay-up paths post a balanced `repairs` debit / `cash` credit for
  8,500 cents and recompute `finance.cashCents` from the ledger
  (`machinery-logistics.ts:1642-1658, 1684-1688`; `machinery-system.ts:2495-2512`). The
  `unlay_machine` reversal posts another balanced 8,500-cent entry
  (`machinery-logistics.ts:1810-1825`); `draw_machine_from_layup` posts nothing.
- **source-verified** avoided cold-soak loss preserves condition, and condition drives
  `resaleValueCents` through `withRecomputedResale`
  (`machinery-system.ts:2653-2658`; `machinery.ts:506-590`), so the benefit reaches NAV.
- **source-verified** the exposure loss is bounded (8 points/night, six charged nights), so the
  benefit side is finite and comparable to the fee in principle.
- **source-verified** the fee is an expense: it lowers cash and net income with no asset leg.

## Gaps

- **source-verified** the fee is flat: 8,500 cents for every machine regardless of
  `fullConditionValueCents` (starting-fleet resale values span 600,000–5,500,000 cents at
  their stamped conditions, and the full-condition basis is higher;
  `catalog/data/equipment.json`). There is no calibration or provenance comment, and
  the same number appears in unrelated constants (`shop.ts:569`, `crop-completion-harvest.ts:513`,
  `scripted-day-loop.ts:18`).
- **source-verified** the avoided loss is never reported on the lay-up result; the only
  avoided-loss figure is the advisory per-night comparator, which is cap-unaware.
- **source-verified** the Night pass can overdraw cash because it has no balance check
  (`machinery-system.ts:2495-2512`) while the tool refuses below 8,500
  (`machinery-logistics.ts:1611-1620`); negative cash is permitted by the invariants
  (`state/invariants.ts:247-251, 1551-1552`).
- **source-verified** storage prep is booked to `repairs` even though a `storage` expense
  account exists (`ledger.ts:98, 116`), mixing storage with repair spend.
- **source-verified** the paid `unlay_machine` reversal charges the fee again, so a lay-up /
  unlay cycle costs 17,000 cents while the free draw path costs 8,500.

## Fix

- Scale the fee by `fullConditionValueCents` within a published band (or publish a storage cost
  table) and add the fog/winterisation cost.
- Return `avoidedColdLossCents` from the lay-up result using the same cap-aware exposure helper
  the Night pass uses.
- Add the cash guard to the Night pass, and post storage prep to `storage`.

## NAV note

**source-verified** the benefit reaches NAV only through machine resale (condition), not
through a separate storage asset; a laid-up machine is not marked up while stored, so the
decision is fee now versus depreciation avoided.
