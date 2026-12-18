# Stage 3 — Book value: is `resaleValueCents` a live state field the sale debits, or a display number?

## Short answer

`resaleValueCents` is a **live state field** — written by the canonical condition write and read by NAV, lender collateral and obligation reads. But `sell_machine` **does not debit it**. The sale removes the machine (so NAV drops by the field) and books gain/loss against a different basis (`machineBookValueCents`, which is full-condition value for opening-fleet machines). The two bases are the root of the highest-severity finding in this audit.

## The field is live

- Sole condition/resale writer: `src/farmbench/engine/machinery.ts#withRecomputedResale` (561–574), called from wear (`applyMachineWear`, 284), repair (`repairMachine`, 472), shop jobs, event damage (`events.ts:1037`), crop harvest wear (`crop-completion-harvest.ts:547`), machinery-system cold/service passes (`machinery-system.ts:2654`) and infrastructure (`infrastructure-assets.ts:1502`).
- Readers: NAV machinery bucket (`src/farmbench/engine/scoring.ts` 780–783), lender collateral (`lender.ts:723`), obligations/prepaid machinery value (`finance/obligations-night.ts:654`), observation and status views, and the machinery invariant label (`state/invariants.ts:1570`).
- So it is not display-only. It is what scoring carries.

## The sale does not use it

`src/farmbench/tools/registry/machinery.ts#sell_machine` (1457–1606) computes:

- gross = `machineSaleQuoteCents(machine, state.clock)` (1522) → condition × hours/age × 25% haircut;
- book = `machineBookValueCents(machine, accountBalanceCents(state.ledger, 'equipment'))` (1525–1528);
- gain/loss = `max(0, proceeds − book)` / `max(0, book − proceeds)` (1529–1530);
- posting: cash debit proceeds, equipment credit book, `other_income` credit gain, `equipment_disposal_loss` debit loss (1531–1568);
- then `sellMachine(posted, machineId, proceeds, {cashAlreadyPosted:true})` removes the machine from `machinery.machines` (1580–1582; helper at `src/farmbench/engine/equipment-acquisition.ts#sellMachine` 78–99).

`machineBookValueCents` (machinery.ts:1918–1933) is `purchaseCostCents` when stamped, otherwise `fullConditionValueCents`; when a purchase cost and an equipment ledger balance are both supplied it is capped by the **whole-fleet** equipment balance.

## Probe evidence (seed 1)

| Machine | stored `resaleValueCents` (NAV) | `machineBookValueCents` | gross quote | net proceeds |
| --- | --- | --- | --- | --- |
| `combine_class7` | 825,000 | 9,166,667 | 825,000 | 785,250 |
| `planter_8row` | 750,000 | 1,538,462 | 750,000 | 712,500 |

Selling the combine posted **8,381,417¢ of loss**, moved NAV by **−39,750¢**, and moved the `equipment` account from **0 to −9,166,667¢**. The second sale took equipment to −10,705,129¢.

## What works

- The NAV mark and the sale quote agree for opening-fleet machines (no acquisition stamp): stored resale = gross quote in both probe rows, so the agent sees the number it will be paid.
- The condition write keeps the field fresh, so NAV is not a stale mark.

## What is broken or missing for an AI agent

1. **Disposal basis is not a basis NAV ever carried (High, H1).** The opening balance sheet (`src/farmbench/engine/scenario.ts` 675–696) posts only cash + inventory against owner equity; the opening fleet has no purchase cost and no equipment debit. The sale then credits `equipment` by full-condition value, an amount 11× the carried NAV of the combine, so the asset account goes deeply negative and the P&L reports a loss ~211× the real NAV effect.
2. **The negative equipment balance poisons later disposals.** With `equipment < 0`, `machineBookValueCents` returns 0 for a machine that was just bought. The probe's undelivered `subsoiler` (cost 900,000¢) sold with `bookValueCents: 0` and `gainCents: 639,750`, booking `other_income` while its purchase debit stayed stranded. The same cap is fleet-wide, so book value depends on the order of sales.
3. **No invariant catches a negative equipment asset.** `assertStateInvariants` checks the ledger is balanced, not that an asset account has a sane sign, so the state validates.

## How to fix

- Give opening-fleet machines a real `purchaseCostCents` (their opening NAV resale mark or catalog anchor) and post a matching opening `equipment` debit against owner equity in `scenario.ts`, so the ledger opening agrees with the machinery NAV.
- Or keep the ledger lean but make `sell_machine` credit `equipment` only up to its non-negative balance and route the remainder to an explicitly named opening-basis account (e.g. `owner_equity`/`opening_disposal_loss`) instead of `equipment_disposal_loss`.
- Make the book basis per-machine (a persisted cost lot), not `min(basis, fleet balance)`, and add an invariant that asset accounts used by `machineBookValueCents` are non-negative.
- Add a regression probe asserting `lossCents` is bounded by the NAV delta of the sale plus a published tolerance.
