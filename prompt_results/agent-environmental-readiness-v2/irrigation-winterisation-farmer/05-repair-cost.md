# Stage 5 - Repair cost

Question: is the repair really charged and settled?

## What works

- **source-verified** a burst record carries `repairCostCents` (65,000) and `burstUntilDay`
  (`agronomy-field-weather.ts:283-289`). `settleAgronomyCharges`
  (`src/farmbench/engine/agronomy-charges.ts:26-108`) posts a balanced `repairs`/`cash` ledger entry
  for each record through `postOnceKeyedLedgerEntry` keyed by
  `burstIrrigationRepairOnceKey(fieldId, yearIndex)` (`agronomy-charges.ts:13-24`, `62-82`), and
  `agronomy.ts:2211-2237` writes the ledger and decrements `finance.cashCents` by the settled total.
- **source-verified** the Night stamp sets `burstCostPosted: true` at the same time
  (`agronomy.ts:2177-2193`), so the later repair tool only clears the stamp and cannot post a
  second charge (`src/farmbench/tools/registry/infrastructure.ts:685-750`).
- **source-verified** `repair_burst_pipe` (`infrastructure.ts:653-752`) posts the outcome-derived
  cost when the Night authority has not already posted it, and reports
  `settledFrom: 'night:burstRepairs' | 'burstPipeOutcome.repairCostCents'` plus `chargePosted`.
- **source-verified** the 65,000c is an order of magnitude above the 6,000c close-out
  (`water-rights.ts:1034-1041`), so the asymmetry is intentional and priced.

## Gaps

- **F5 (Low, still present):** the repair is the flat `BURST_PIPE_REPAIR_COST_CENTS = 65_000`
  (`water-rights.ts:1041`) regardless of field acres, pivot value or system condition. The
  origin marker exists only in the repair tool's immediate result (`settledFrom`), not on the
  persisted field, the notice or the ledger memo, so the agent cannot later distinguish a
  recorded burst from the synthesised fallback (`agronomy-charges.ts:46-59`).
- The repair bill is posted at Night regardless of whether the agent later repairs; the 21-day
  window does not change what was charged (see 06-recovery.md).

## Fix

- Scale the repair by system acres within a published band (for example a base fee plus a
  per-acre term) and stamp an origin (`recorded` vs `synthesised`) on the field/notice/ledger memo
  so a settled bill can be reconciled later.
