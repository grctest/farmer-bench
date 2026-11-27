# Stage 02 — Opening and eligibility

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Published eligibility/capacity checked | `tools/registry/markets.ts#buy_futures` (`847-850` bushel-only crop gate, `878-883` quote, `890-896` qty/side) | Flower bunch crops rejected with `NON_BUSHEL_LOT`; no quote → `INVALID_HEDGE`; qty>0, side long/short | S |
| Cash charged once | `markets.ts:899-909` then `936-952` | Insufficient cash → `INSUFFICIENT_FUNDS`, state unchanged; success posts one balanced `margin`/`cash` pair | S |
| Unique id and dates | `markets.ts:922-935` | `FUT-<yearIndex>-<day>-<n>` derived from current position count; `expiryDay`/`expiryYearIndex` persisted | S |
| Rejected opening posts nothing | `markets.ts:847-909` early returns | Every rejection returns the original `state` and no ledger entry | S |

## Complete trace

- **Tool / schema**: `buy_futures` (`M/A/E`); handler reads `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`; no price argument is accepted as authoritative (`IGNORED_SALE_PRICE_ARGS` in `engine/markets.ts:118-130` echoes caller price keys as ignored on sale paths).
- **Registration / availability**: single `markets` entry; no domain prerequisite beyond having a market (always present core state).
- **Handler**: `tools/registry/markets.ts:843-974`.
- **Engine mutation**: `postLedgerEntry` (`markets.ts:936`) and `market.positions` append (`961-964`); `finance.cashCents` recomputed from ledger (`957-959`).
- **Scheduler / Night caller**: `engine/market-system.ts#enforceFuturesMaintenance` (`market-system.ts:328`) can close the position at Night.
- **Persisted state / invariants**: `state.market.positions`, `state.ledger`; `assertStateInvariants` (`state/invariants.ts:175`) after tick.
- **Observation / alert**: `get_futures_positions` (`quotes.ts:589`); enabling tool `close_position` (`quotes.ts:632`).
- **Ledger / NAV**: one margin debit; `margin` bucket in `computeDetailedNav` (`scoring.ts:591,623`).
- **Recovery**: `INSUFFICIENT_FUNDS`, `INVALID_HEDGE`, `NON_BUSHEL_LOT`, `VALIDATION_ERROR` all specific and non-destructive; caller retries after adding cash or correcting crop/qty.
- **Evidence class**: S; no runtime probe.
