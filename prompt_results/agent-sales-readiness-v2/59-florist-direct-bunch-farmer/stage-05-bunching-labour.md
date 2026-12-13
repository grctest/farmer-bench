# Stage 5 - Bunching labour: is it posted to cash, and is the hourly rate a loaded wage?

## Probe

Command (not run in this source-only batch): seed 1, `sell_direct` 100 florist bunches and diff cash and the `labor` expense against the `revenueCents`. No observed delta is claimed.

## Source inspected

- `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (`direct-channels.ts:12`, declared provisional).
- `directLabourCostCents(minutesPerUnit, quantity, hourlyCents = 1_800) = round(minutes*quantity*hourly/60)` (`:129-144`).
- Florist sale: `labourMinutes = channel.labour_minutes_per_unit ?? 0` (2 for florist_direct, `markets.json:110`), `labourCents = directLabourCostCents(...)` (`market-channels.ts:1239-1240`), insufficient-cash gate (`:1241-1251`), and the posting `labor` debit / `cash` credit (`:1267-1288`).
- Livestock branch posts the same labour (`:978-1000`).

## Assessment

Labour reaches cash, so the helper is not advisory. But (F2, medium): the labour is cash-only - it does not consume worker hours or require a crew. `state.labour` is never read on this path, while field work orders require an operator. At the florist channel's 2,400 bunches/day and 2 min/bunch that is 80 labour hours/day that can be paid for with cash and no workers. Also, `DIRECT_LABOUR_CENTS_PER_HOUR` is a provisional literal, not tied to the payroll wage authority (the prompt's "loaded wage" check). Fix: charge hours against the labour pool (or cap daily bunches by available crew hours) and derive the hourly rate from the payroll/wage table.

Runtime: not re-probed.
