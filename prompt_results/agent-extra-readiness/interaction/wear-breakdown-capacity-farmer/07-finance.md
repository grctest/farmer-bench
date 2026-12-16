# Stage 7 - Finance

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Repair charges post real ledger entries through the repair tool and shop paths
  (`repairMachine` callers in `src/farmbench/tools/registry/machinery-repair.ts`
  and `src/farmbench/engine/shop.ts#completeRepairJob`), and `postCappedLiabilityOnce`
  / `repairLedgerOnceKey` bind a repair to machine and job
  (`lat.md/finance.md#Final finance parity pass`).
- Work-order wear posts `repairs` debit and cash/inventory credit
  (`postWorkOrderCosts`, scheduler/index.ts:2163-2200).
- Machine fire losses post once per fire with cash
  (`settleMachineFireLoss`, `lat.md/machinery-labor.md#Machinery wear`).

## What is broken or missing

- The breakdown event itself is free: no ledger entry until repair. So wear and breakdown are not symmetric - wear posts through work orders, breakdown waits for a paid action.
- `repairPartsDelayDays` changes downtime but not the quote's cash; parts cost comes from the shop parts table when ordered through `manage_shop`, a second authority.

## Fix

- Post a bounded breakdown-loss accrual (insurance-eligible or repairs-expensed) at the Night the unit goes out of service, once-keyed per machine/tick, so a broken fleet is visible in the books and not only in capacity.
