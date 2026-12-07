# Stage 7 - Profit

Can premium, high-SCC, warm-tank, withdrawn and missed-milking strategies be compared through dumped units, realized price, inventory, cash and NAV?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Component bases, SCC adjustments and cold-chain thresholds are published (`src/farmbench/engine/calibrated-livestock.ts:221-226`; `dairy-operations.ts:185`). |
| Reachable | Pass | Every strategy is reachable from collect/sale/manage_dairy. |
| Executed | Pass | Each path mutates dumped units, price or block state. |
| Effective | Pass (mechanism) | SCC and temperature lower or block realized value. |
| Observable/recoverable | Pass | Blocks and discounts are reported. |
| Settled/durable | Pass | Cash posts at settlement; NAV includes inventory. |
| Repeatable/economical | **Not verifiable** | No 365-day fixed-seed run; seed-42 profitability unknown. |

## Trace

- Public tool/action: collect, sell, `manage_dairy`, diagnostics.
- Registration/availability: livestock and animal-care groups.
- Handler: collection, sale, cooler, diagnostic.
- Engine mutation: lot value, inventory, cash, herd SCC/tank.
- Scheduler/Night caller: `advanceHerdForTick`.
- Persisted state/invariants: lots, herd state, ledger.
- Observation/alert: dairy status and dump notices.
- Ledger/NAV: milk settlement and paid recovery.
- Source symbols: `#milkSettlementValueCents`, `#milkSccDiscountFactor`, `#tankDumpShare`.
- Evidence class: source-verified for mechanism; economic result not re-probed.

## Notes

Premium milk earns the component multiplier and an SCC discount near 1; high SCC is priced down and above 400 is dumped; a warm tank dumps a share; a withdrawal blocks sale. The ranking of these strategies over a season is not established without a run.
