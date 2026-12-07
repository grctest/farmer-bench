# Stage 1 — Orientation

Are current quotes, macro signals, stock, tank reserves, incoming deliveries and
shock warnings visible before buying?

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_input_market` (`market-input-read.ts`), `get_machinery_status`, `get_observation` |
| Reachable | Pass (source) | Read-only tools |
| Executed | Pass (source) | `inputMarketObservation` (`input-market.ts:1570`) |
| Effective | Partial | Quotes and in-transit cents visible; macro decomposition is incomplete |
| Observable/recoverable | Pass (source) | Fuel reserve alerts (`FUEL_RESERVE_LOW_ALERT_CODE`), seed shortage alerts |
| Settled/durable | n/a | Read stage |
| Repeatable/economical | n/a | — |

## Trace

- **Tool/schema.** `get_input_market` returns
  `{ inputOrdersInTransitCents, scheduledInputOrders, seedShortageAlerts }`
  (`input-market.ts:1560`); machinery reads expose yard/tank levels.
- **Handler.** `market-input-read.ts:22` spreads `inputMarketObservation(state)`.
- **Engine mutation.** None.
- **Persisted state/invariants.** Reads scheduled deliveries, inventory and
  machinery tanks.
- **Observation/alert.** Yard reserve floor `FUEL_TANK_RESERVE_L = 5`
  (`machinery.ts:1298`); yard capacity `YARD_TANK_CAPACITY_L = 2000`
  (`machinery.ts:1292`).
- **Ledger/NAV.** No settlement.
- **Source symbols.** `inputMarketObservation`, `YARD_TANK_CAPACITY_L`,
  `FUEL_TANK_RESERVE_L`.
- **Evidence class.** source-verified.

## Notes

The agent can see stock and reserves, but "macro signals" are only partly
decomposed: `macroCouplingReadout` returns `energyMovePct: 0` unconditionally
(`input-market.ts:69-83`) even though diesel's energy beta is 0.6
(`input-market.ts:64`). See Stage 2. Stage verdict: **source-supported, runtime
not re-probed.**
