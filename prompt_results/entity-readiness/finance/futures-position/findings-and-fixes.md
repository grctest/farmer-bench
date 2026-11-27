# Findings and fixes — futures position

Severity scale: Critical (core-loop blocker / state corruption / mint / harness crash), High (advertised capability dead, materially misleading, exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## FUT-01 — Readout maintenance floor ignores standing uplift

**Severity: Medium.** **Class: source-verified.**

`tools/registry/quotes.ts#getFuturesPositions` computes `maintenanceFloorCents: Math.round(notional * FUTURES_MAINTENANCE_MARGIN_RATE)` at `quotes.ts:622-624`. Night enforcement instead uses `engine/market-system.ts#futuresMaintenanceFloorCents` at `market-system.ts:968-977`, which multiplies by `standingFactor = 1 + (50 - score)/500` from the persisted processor score. With a low score (e.g. 0), the real floor is 1.1× the published rate; the readout understates the call threshold, so an agent can believe equity is safe when Night will liquidate.

- **Exact fix**: import `futuresMaintenanceFloorCents` from `engine/market-system.ts` into `tools/registry/quotes.ts` and replace `quotes.ts:622-624` with `futuresMaintenanceFloorCents(state, position, markCents)`. Keep `FUTURES_INITIAL_MARGIN_RATE` for the initial deposit line (`619-621`) and add a `standingScore` field so the difference is explainable.
- **Positive regression**: seed a farm with processor score 0, open a long position at a known mark; assert `get_futures_positions.maintenanceFloorCents === round(notional * 0.06 * 1.1)` and that Night liquidates at the same threshold.
- **Negative regression**: at a neutral score of 50, assert the readout floor equals the Night floor exactly; assert a caller-supplied `score` argument is ignored.

## FUT-02 — Next-year futures expiry omitted from deadline wall

**Severity: Medium.** **Class: source-verified.**

`tools/registry/finance.ts#namedDeadlines` at `finance.ts:215-218` adds `futures_expiry:<id>` only when `position.expiryYearIndex === state.clock.yearIndex`. `tools/registry/markets.ts#buy_futures` sets `expiryYearIndex = yearIndex + 1` whenever `deliveryDay < current day` (`markets.ts:927-930`). Such a position has no deadline disclosure for the remainder of the current year, which is material agent friction around a forced-liquidation deadline.

- **Exact fix**: in `finance.ts:215-218`, convert both expiry and clock to absolute day ordinals via `core/calendar.ts#absoluteRunDay` and add the deadline when `0 <= expiryOrdinal - currentOrdinal <= horizonDays`; keep the `expiryYearIndex` field in the id.
- **Positive regression**: on day 350 open a day-10 position (expiry next year) and assert `get_upcoming_obligations` includes `futures_expiry` with `enablingTool:'close_position'` by day 360.
- **Negative regression**: an expiry more than `horizonDays` away must not appear; a same-year expiry still appears exactly once.

## FUT-03 — Prompt-cited underscore constants are aliases, not stale symbols

**Severity: Low (informational).** **Class: source-verified.**

`_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` exist at `engine/markets.ts:109-111` and forward to `FUTURES_MAINTENANCE_MARGIN_RATE` (0.06), `FUTURES_CARRY_BPS_PER_DAY` (0.6), `FUTURES_CONVERGENCE_DAYS` (120) at `88-101`. `market-system.ts:976` consumes `_MAINTENANCE_MARGIN_RATE`; `markets.ts:613,653` consume the canonical carry/convergence constants. No divergent second table exists. Recorded so the aliases are not misreported as dead or duplicated.

- **Exact fix**: none required; if consolidating, delete the aliases only after updating `market-system.ts:976` to the canonical name.
- **Positive regression**: assert all six exports resolve to the published values and that changing the canonical value changes the alias.
- **Negative regression**: assert no other module defines a second maintenance/carry/convergence literal.

## Unambiguously verified capabilities (no finding)

Initial margin 8% charged once (`markets.ts:899-952`), balanced settlement with `accounts_payable` for losses past margin (`market-system.ts#futuresSettlementEntries:918-960`), Night forced liquidation with `MARGIN_LIQUIDATION` notice (`market-system.ts:997-1030`), engine-derived marks (`markets.ts#futuresMarkPriceCents:626`), standing-aware floor at settlement (`market-system.ts:968-977`), unique position ids (`markets.ts:922`), specific non-destructive rejection codes (`markets.ts:847-920`), and durable ledger/NAV (`scoring.ts:591,623`). All **source-verified**; not runtime-probed.

## Regression scenario inventory (requested by prompt)

| Guard | Positive scenario | Negative scenario |
|---|---|---|
| Insufficient cash | add cash then `buy_futures` settles | cash below margin → `INSUFFICIENT_FUNDS`, ledger unchanged |
| Ineligible collateral | bushel crop opens | `cut_flowers` → `NON_BUSHEL_LOT` |
| Missed notice | FUT-02 fix publishes next-year expiry | >horizon expiry invisible by design |
| Covenant breach | day 306 breach blocks new credit (`lender.ts`) | clean record no breach marker |
| Caller-forged price | engine quote used | caller `priceCents` echoed as ignored |
| Duplicate settlement | first close settles | second close `UNKNOWN_POSITION` |
| Blocked sale | lien released then sale settles | pledged lot → `SALE_REQUIRES_LIEN_RELEASE` |
