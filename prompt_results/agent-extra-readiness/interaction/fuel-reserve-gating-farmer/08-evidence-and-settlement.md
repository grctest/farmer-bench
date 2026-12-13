# Stage 8 - Evidence and settlement

Prompt stage 8: does a fixed-seed year show fuel state changing decisions and
cash, or is it cosmetic?

## Is fuel cosmetic?

**No.** Fuel level changes three real decisions at the source level: dispatch
(`FUEL_EMPTY` verdict), mid-work pause (reserve hit), and the refuel/tank clamp.
Cash changes through refuel (delivery + drawn book value) and through work
(charged burn + wear). The reserve is consumed by five distinct readers
(stage 4). The defects are in *how much* is charged, not whether fuel matters.

## Probe design (not run in this batch)

The prompt describes a fixed-seed dispatcher probe
(`createRun({seed:'1'})` -> `createSession` -> `invokeTool`), but the batch
rules forbid running dispatcher probes. The probe to run later:

Setup: `--seed 1`, standard realism ruleset, 365 days.

1. `get_machinery_status`, `get_inventory`, `get_observation` - record tank,
   yard diesel, quote, reserve.
2. `refuel` a machine from the yard to full; record `costCents`,
   `consumedBookCents`, `ledgerPostingId`, and the ledger postings
   (`fuel_expense` and `inventory` legs).
3. Work a field order for one phase; record the order's `lastProgressHours`,
   the machine tank delta and the `fuel`/`inventory` posting.
4. Repeat until the tank is just above the reserve, then work one more phase -
   record whether the order progressed and how many litres were actually drawn
   vs charged.
5. Pause on dry, call `get_work_order_resume`, `resume_work_order` - record
   whether it is allowed with a dry tank.
6. Reconcile: total `fuel` + `fuel_expense` debits vs litres actually delivered
   and burned; the `inventory` account vs diesel lot values; cash vs postings.

Expected today (from source): the fuel debits exceed the litres burned
(FR-01); the dry-adjacent phase progresses with a capped draw (FR-02); the
resume readout has no fuel field and allows the resume (FR-03).

## Settlement

Fuel is settled in cash and in inventory at both refuel and burn, so the
mechanic is not notice-only. The double expense means the settled amount is
wrong, not absent. A 365-day NAV comparison was not run.

## Verdict

Live, observable and gated - but not correctly charged. Fix FR-01 before using
the season's fuel cost as evidence for anything.
