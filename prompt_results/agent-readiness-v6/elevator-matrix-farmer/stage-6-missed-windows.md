# Stage 6 — Missed windows

Scheduled deliveries and `applyDeliveryWindowMisses` at Night, penalty funds, receivable/cash effects, recovery, year-boundary behaviour; `DELIVERY_REQUIRED`, `DELIVERY_DEFERRED`, `SLOT_REQUIRED`, `NOT_AT_ELEVATOR` specificity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | codes emitted by `logisticsToolEntries`; miss notice `DELIVERY_WINDOW_MISSED` |
| Reachable | pass | Night pass |
| Executed | pass | `applyDeliveryWindowMisses` defined `market-system.ts:889`, called `:439` |
| Effective | pass | standing delta + penalty fund + notice (`:911-939`) |
| Observable/recoverable | pass | notice names booking, buyer, days late |
| Settled/durable | pass | missed booking removed so the penalty is charged once (`:885-887`, `:932`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: n/a (Night).
- Registration/availability: n/a.
- Handler: `createMarketSystem` (`market-system.ts:305`).
- Engine mutation: `scheduled` filtered, `programsState.funds` penalty, standing.
- Scheduler/Night caller: `market-system.ts:439`.
- Persisted state/invariants: `deliveryMissKey(buyer)` fund.
- Observation/alert: `DELIVERY_WINDOW_MISSED` notice (`:923-930`).
- Ledger/NAV: penalty receivable/cash.
- Source symbols: `applyDeliveryWindowMisses` `market-system.ts:889`; `deliveryMissPenaltyCents` `:881`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
