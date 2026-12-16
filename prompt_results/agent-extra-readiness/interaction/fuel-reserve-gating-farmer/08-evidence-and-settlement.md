# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: fuel-logistics probes named in
the prompt family; runtime-probed: none.

## What works

- Fuel state is deterministic under a fixed seed: all draws are on named streams
  (`machinery`, `markets`), and tank arithmetic is integer-cent/hundredth-litre
  rounding (machinery.ts:1477-1497, 1558-1566).
- A fixed-seed dispatcher probe (`createRun({seed:'1'})` -> `createSession` ->
  `invokeTool`) can observe tank before/after, yard stock, scheduled delivery, ledger postings and the `FUEL_EMPTY` refusal in one run.
- `get_machinery_status`, `get_inventory` and `get_work_order_resume` expose each of those facts, so the chain is auditable.

## What is broken or missing

- No committed probe asserts the tank-to-ledger identity; the double-expense defect (stage 6) would pass every existing hash check because it is deterministic.
- The reference year is NAV-only and would hide a mis-booked fuel expense inside a small aggregate.

## Fix

- Add the reconciliation probe: for one machine over a fixed-seed week, assert
  (opening tank + refuels - burn = closing tank) and
  (`fuel` + `fuel_expense` debits = burned litres x one delivered price), failing
  on any inventory credit without a matching debit.
