# Stage 8: Evidence and settlement

A fixed-seed year should show fuel state changing decisions and cash, or the
mechanic is cosmetic.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Status, capacity, ledger |
| Reachable | Pass | All seams have live callers |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Partial | Burn/gate live; refuel settlement has 12-F1 and 12-F2 |
| Observable | Pass | Low-reserve alert, refusal codes, ledger |
| Settled | Partial | Two parallel fuel accounting tracks |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: `refuel`, `activate_work_order`, `get_machinery_status`,
  `end_phase`.
- Registration/availability: machinery registries.
- Handler: burn, gate and cost posting as in stages 3-6.
- Engine mutation: tank, inventory, ledger.
- Scheduler/Night caller: machinery tick and `runScheduler`.
- Persisted state/invariants: tank, pending delivery, ledger.
- Observation/alert: `FUEL_RESERVE_LOW`, `FUEL_EMPTY`, `FUEL_REQUIRED`.
- Ledger/NAV: `fuel_expense`, `fuel`, `inventory`, cash.
- Source symbols: `machineFuelBurnL`, `fuelDeliveryCostCents`,
  `postWorkOrderCosts`.
- Evidence class: source-verified; no runtime transcript.

## Notes

Fuel visibly changes decisions (dry tank refuses/pauses work) and cash (priced
postings), so the mechanic is not cosmetic. Settlement correctness is where the
verdict falls short.
