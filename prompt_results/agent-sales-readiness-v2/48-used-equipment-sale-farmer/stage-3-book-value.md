# Stage 3 — Book value

`resaleValueCents` is a live scored field; the sale debits book value through a separate authority and books the difference.

**Verified `[SV][RP]`.** `collectRawSums` (`engine/scoring.ts:549-552`) sums `machine.resaleValueCents` into the machinery NAV bucket. `sell_machine` computes `bookValue = machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))` (`tools/registry/machinery.ts:1558-1561`), credits `equipment` by that amount (`:1574-1582`) and calls `sellMachine` to remove the asset (`:1613-1615`). Seed-1 probe: `planter_8row` book 1,538,462, proceeds 712,500, loss 825,962.

**Nuance `[SV]`.** `machineBookValueCents` (`engine/machinery.ts:1524-1539`) uses recorded `purchaseCostCents` for in-run buys but falls back to stable full-condition value for opening-fleet machines, so the gain/loss line is not purely a "resale minus book" display number.

**Fix.** None for this stage; the NAV mismatch is stage 7 / F-01.
