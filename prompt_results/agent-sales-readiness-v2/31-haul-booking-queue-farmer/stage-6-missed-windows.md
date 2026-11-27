# Stage 6 — Missed windows

The agent lets a booking expire and expects the night path to detect the miss, change standing and hit the buyer's terms. **Partly ready:** `applyDeliveryWindowMisses` is live on the night path and produces a notice, a standing delta and a per-bushel penalty fund; the cash consequence is still deferred until a later sale to that buyer rather than posted on the miss night.

## What works

- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:639-706`) filters `kind:'delivery'` scheduled items whose window has passed (`:643-654`), computes `daysLate` (`:663-668`), applies `deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:87-93`) through `clampStanding` (`direct-channels.ts:96-98`), removes the booking, writes `funds['delivery_miss:<buyer>']` (`:683-695`) and emits a `DELIVERY_WINDOW_MISSED` notice (`:673-680`).
- It is called on the live night path at `src/farmbench/engine/market-system.ts:250`, inside `createMarketSystem`. [[lat.md/events-markets#Markets and prices]]
- `deliveryMissPenaltyCents` (`market-system.ts:625-632`, 8¢/bu at `:617`) is consumed by `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:902,1096`) and the miss fund is cleared once that buyer is paid (`:1254-1261`).

## What is broken or missing for an AI agent

- **F-05:** the miss writes a *fund marker*, not a cash or receivable debit; a season in which the agent never sells to that buyer again costs nothing. There is no `deliveryMissedAlerts()` source in `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`), so the agent has no labelled enabling alert telling it a penalty is pending.
- Standing is written to `extendedSystems.marketSalePaths.counterpartyStanding` (`market-system.ts:697-704`), a store that `counterpartySalePriceCents` (`:890-904`) does not read; only the elevator settlement path folds it in (stage 7).

## How to fix

1. Post the 8¢/bu miss penalty to a real cash/payable entry on the night of the miss, and retain the marker only as an audit reconciliation.
2. Add a `deliveryMissedAlerts()` observation source with `enablingTool:'schedule_delivery'` and a notice that names the buyer and pending cents.

## Evidence

Source-verified: `market-system.ts:250,617,625-632,639-706,890-904`; `direct-channels.ts:87-98`; `logistics.ts:902,1096,1254-1261`; `observe.ts:1179-1249`. Fixed-seed probe unavailable (F-09). [[lat.md/compliance-trade#Trade integrity]]
