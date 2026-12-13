# Stage 7 - Finance

Prompt stage 7: do wear, breakdown, lay-up and repair post real ledger cost
rather than a notice-only record?

## What works

- **Repair charges the ledger.** `repair_machine` posts a once-keyed entry:
  `repairs` debit; `cash` credit for labour; `inventory` credit for parts
  (`tools/registry/machinery-repair.ts:413-440`). The settlement key is
  `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)` (`325-327`),
  so a replay returns `ALREADY_SETTLED` instead of posting twice. Cash is
  reconciled from the ledger (`447-452`).
- **Lay-up charges the ledger.** The Night pass and `lay_up_machine` both post
  `repairs` debit / `cash` credit of `MACHINE_LAY_UP_COST_CENTS` = 8,500
  (`machinery-system.ts:2529-2546`; `machinery-logistics.ts:1690-1705`).
- **Wear and cold exposure move scored NAV.** `withRecomputedResale`
  (`machinery.ts:301-334`) and the cold-soak pass lower `resaleValueCents`,
  which the machinery NAV bucket reads. A breakdown grounds an asset whose
  book basis and repair quote both matter (`repairQuoteCents` is NAV-scaled,
  `machinery.ts:1098-1107`).
- The financial statements read the same ledger (`buildFinancialReport`,
  `buildBalanceSheetReport` - see `lat.md/farm-plan` consumers), so the
  posted repair/lay-up costs are visible.

## What is broken or missing

1. **WB-03 - lay-up has no once key.** Each lay-up posts 8,500 cents
   (`machinery-system.ts:2529-2546`); the free draw-out tool clears the stamp
   (`machinery-logistics.ts:1943+`), so the next freezing Night posts again.
2. **Wear and breakdown post nothing.** Condition decay is a NAV write-down
   with no `losses`/`accumulated depreciation` entry (`machinery.ts:301-334`),
   and a breakdown posts no cost at all until the agent repairs
   (`machinery-system.ts:493-510`). Scored NAV and book equity therefore
   diverge by accumulated wear.
3. **WB-04 - dealer parts credit inventory without consuming the lot.**
   `inventory` is credited for the parts value on every dealer repair with a
   spare-parts lot present (`machinery-repair.ts:423-432`), while the lot is
   only decremented on the yard path (`244-280`). The inventory account and the
   lot rows disagree after the second dealer repair.

## Fix

- Add a once key to lay-up (`lay-up:${machineId}:${yearIndex}`) (WB-03).
- Decide the wear accounting: post depreciation with a once-per-tick key, or
  document the mark-to-market choice.
- Consume one spare-parts unit on the dealer path too (or stop crediting
  `inventory` there) and give the farm a way to buy parts (WB-04).
