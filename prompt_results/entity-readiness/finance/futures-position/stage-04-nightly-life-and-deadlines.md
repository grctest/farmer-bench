# Stage 04 — Nightly life and deadlines

**Verdict: Partial (Night lifecycle live; cross-year deadline blind spot FUT-02).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Night accrual / margin call / forced liquidation | `engine/market-system.ts#enforceFuturesMaintenance` at `980-1033`, called at `328` | Unrealized P&L vs standing-aware floor; forced liquidation posts balanced entries and a `MARGIN_LIQUIDATION` notice | S |
| Carry and convergence published constants | `engine/markets.ts#FUTURES_CARRY_BPS_PER_DAY` (`98`), `#futuresMarkPriceCents` (`626`), `#FUTURES_CONVERGENCE_DAYS` (`101`) | Deferred mark = spot + carry with 120-day convergence, used at `market-system.ts:1420,1488` | S |
| Specific deadline | `tools/registry/finance.ts#namedDeadlines` at `215-218` | Adds `futures_expiry:<id>` with `enablingTool:'close_position'` within `horizonDays` | S |
| Missed-deadline non-destructive path | `market-system.ts#enforceFuturesMaintenance` (`997-1030`) | Missed close ends in forced liquidation at Night with cash/AP posting, not an exception or mint | S |

## Complete trace

- **Scheduler / Night caller**: `engine/tick.ts#runTick` → `createStandardSystems` market slot → `market-system.ts#createMarketSystem` (`engine/market-system.ts:328` calls `enforceFuturesMaintenance`). Four phases/day, 1460 ticks/year (`core/calendar.ts`, `simulation.md` CA).
- **Engine mutation**: ledger posting and position removal (`market-system.ts:999-1018`).
- **Observation / alert**: `MARGIN_LIQUIDATION` notice (`1022-1028`); deadline wall `get_upcoming_obligations` via `namedDeadlines` (`finance.ts:215`).
- **Finding FUT-02**: `finance.ts:216` requires `position.expiryYearIndex === state.clock.yearIndex` before adding the deadline. A position opened with `deliveryDay < current day` gets `expiryYearIndex = yearIndex + 1` (`markets.ts:927-930`), so its expiry is absent from the payable/deadline wall for the rest of the current year. Fix: compare absolute ordinals (`yearIndex*365+expiryDay`) to the current ordinal and include the next-year expiry when within the horizon.
- **Positive regression**: open a day-10 position on day 350 (expiry next year day 10) and assert `get_upcoming_obligations` reports `futures_expiry` within the 60-day horizon at day 360.
- **Negative regression**: an expiry two years out must not appear; the current-year gate remains for same-year expiries.
- **Evidence class**: S (deadline defect); no runtime probe.
