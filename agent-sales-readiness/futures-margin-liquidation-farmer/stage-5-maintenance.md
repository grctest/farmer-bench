# Stage 5 — Maintenance

The agent needs a maintenance call and forced liquidation to fire at the documented 4% floor, on a live nightly path, with balanced cash. This stage is functionally wired and is the strongest counter-evidence to the prompt's suspected dead seam: `enforceFuturesMaintenance` runs inside the nightly market tick and posts a balanced `futuresSettlementEntries` posting. Remaining defects are a missing pre-liquidation warning, a position-id collision that can over-liquidate, and a non-deduplicated notice id.

## What works

- **Live caller chain:** `enforceFuturesMaintenance` is defined at `src/farmbench/engine/market-system.ts:758-815` and called only at `:188`, inside the `if (clock.phase === 'night')` branch of `createMarketSystem` (`:102`). `createMarketSystem` is registered at `src/farmbench/engine/systems.ts:176`, and `markets` is in `CANONICAL_SYSTEM_ORDER` at `src/farmbench/engine/tick.ts:29`, so the nightly market system really runs. [[lat.md/finance-night]] [[lat.md/simulation#Tick ordering]]
- **Threshold logic:** `mark` comes from the engine quote (`:766-768`); `unrealized = round((mark − entryPrice) × qty × direction)` (`:769-773`); `equity = marginCents + unrealized`; `floor = round(notional × FUTURES_MAINTENANCE_MARGIN_RATE)` with the 4% rate at `src/farmbench/engine/markets.ts:49` (`:774-775`); positions at or above the floor are skipped (`:776`).
- **Balanced forced liquidation:** on breach it calls `futuresSettlementEntries(position.marginCents, unrealized)` (`:778`), posts it through `postLedgerEntry` (`:779-783`), removes the position from `state.market.positions` (`:794-796`), resyncs `finance.cashCents` from the ledger (`:786-790`), and emits a `MARGIN_LIQUIDATION` notice (`:800-806`). No unbalanced-ledger throw is possible in the normal loss regimes (Stage 6). The prompt's suspected "maintenance enforcement may not post balanced P&L" seam is therefore **not** present in the shipped source.
- `createFinanceSystem` (`finance-system.ts:75`, wired at `systems.ts:185`) does not itself receive margin entries; the market system posts directly to the shared ledger, which is sufficient because the ledger and `finance.cashCents` stay in sync. [[lat.md/finance#Night settlement]]

## What is broken or missing for an AI agent

- **No pre-liquidation warning.** The only margin notice fires after liquidation (`:800-806`); the agent has no chance to top up margin or close voluntarily before the forced sale.
- **Position-id collision (F-05).** `buy_futures` builds ids from `FUT-<year>-<day>-<positions.length+1>` (`registry/markets.ts:1239`). Opening positions 001 and 002, closing 001, then opening again yields a duplicate 002. The liquidation filter matches by id (`:794-796`), so liquidating one of two duplicate-id positions removes both, and the `NOTICE-MARGIN-${position.id}` ids collide because this notice is not passed through `uniqueNoticeId` (contrast other nightly notices in `market-system.ts:427-431`).
- **Floating floor.** `notional` is recomputed from the *current* mark (`:773`), so the maintenance floor moves with the market rather than being fixed at entry notional; this is a calibration choice worth documenting rather than an outright bug, but an agent cannot see or predict it because there is no position view.

## How to fix

- Add an observation `MARGIN_CALL_WARNING` alert with `enablingTool: 'close_position'` when equity is within a published band of the floor.
- Generate unique position ids (monotonic counter or uuid) and deduplicate the liquidation notice with `uniqueNoticeId`; add a test that closing/liquidating one position leaves a same-day reopened position intact.
- Pin the maintenance floor to entry notional (or document the floating rule) and expose `maintenanceFloorCents` in the observation.

## Evidence

Source-verified: `market-system.ts:102,188,758-815` (threshold, posting, notice), `:427-431` (deduplicated notices elsewhere); `markets.ts:49`; `registry/markets.ts:1239`; `systems.ts:176,185`; `tick.ts:29`. No runtime probe (EIO), see folder README.
