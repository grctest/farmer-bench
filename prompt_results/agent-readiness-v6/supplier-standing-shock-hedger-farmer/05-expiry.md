# Stage 5 — Expiry

**Question:** does a past shock stop affecting quotes, and does the supplier standing effect
persist honestly?

## Verdict

**Pass (source-verified).** `activeSupplyShocks` excludes records whose expiry date has been
reached, and both the quote and order paths read through it, so a past shock stops taxing
quotes and rationing orders immediately. The standing effect lives in
`state.reputation.counterparties` and is not reset at the crop-year boundary. Runtime was
not re-probed.

## Evidence matrix

| Gate | Status | Tool / symbol | Evidence class | Notes |
|---|---|---|---|---|
| Exposed | Pass | `get_input_market` top-level `activeShocks` excludes expired records; each product quote reports `priceMultiplier` and `rationingPct` | source-verified | Expired records remain in `state.supplyShocks.records` with `status: 'expired'` and are not listed as active. |
| Reachable | Pass | `activeSupplyShocks` (`supply-shocks.ts:88`) uses `supplyShockExpired` (`:76`); called from `get_input_market` (`markets.ts:2542`) and `placeInputOrder` (`input-market.ts:727`) | source-verified | `supplyShockExpired` returns true when `day >= expiresDay`. |
| Executed | Pass | `advanceSupplyShocks` (`supply-shocks.ts:279`) runs on the `supplyShocks` tick and calls `expireSupplyShocks` (`:99`) | source-verified | Marks expired records; `appendShockNotices` emits `SUPPLY_SHOCK_EXPIRED` (`:641`). |
| Effective | Pass | Expired records have `status !== 'active'`, so `supplyShockPriceMultiplier` and `supplyShockRationingPct` skip them | source-verified | `get_input_market` recomputes the price from live state on every call. |
| Observable and recoverable | Pass | `SUPPLY_SHOCK_EXPIRED` notice (`supply-shocks.ts:646`, enabling tool `get_input_market` via `observe-alerts.ts:5604`) | source-verified | The record's `expiresYearIndex`/`expiresDay` is returned while active, so the agent can plan around expiry. |
| Settled and durable | Pass | Standing in `state.reputation.counterparties`; nothing clears it at year rollover | source-verified | Order placement marker remains in `programsState.applications`. |
| Repeatable and economical | Pass | Expiry is idempotent (status flips once; notice id dedupes); revalidation only runs when shocks start/expire and returns early when `started` is empty | source-verified | A past shock cannot keep taxing quotes. |

## Complete trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Public tool / action | `get_input_market` (`markets.ts:2530`), `order_input` (`inputs.ts:158`) | Read and order re-check expiry on each call. | source-verified |
| Exact schema | Same closed schemas as stages 2/4 | No expiry argument can be supplied by the caller. | source-verified |
| Registration & availability predicate | `TOOL_REGISTRY` / `providerVisibleTools` / `availableToolsForState` | Admitted on the same phase predicates. | source-verified |
| Handler | `marketsToolEntries` → `activeSupplyShocks`; `placeInputOrder` → `activeSupplyShocks` | Both filter on `state.supplyShocks.records` at the current clock. | source-verified |
| Engine mutation | `expireSupplyShocks` maps active+expired records to `{...record, status: 'expired'}`; `advanceSupplyShocks` persists it | `state.supplyShocks.lastUpdateYearIndex` etc. updated. | source-verified |
| Scheduler / Night caller | Tick system `supplyShocks` via `catalogSystemOptions`/`createStandardSystems` (`systems.ts:85,231`) | Runs every tick after `markets`; handles year rollover inside `advanceSupplyShocks` (annual roll when `lastUpdateYearIndex !== clock.yearIndex`). | source-verified |
| Persisted state & invariants | `SupplyShockState.records[].status`; `assertSupplyShockRecord` (`invariants-advanced-systems.ts:1200-1230`) rejects an active record whose expiry day is before the clock | Standing bound by `assertReputation` (`invariants-community.ts:199`). | source-verified |
| Observation / alert | `SUPPLY_SHOCK_EXPIRED` notice; `get_input_market` product `priceMultiplier: 1`; `get_reputation` still shows the standing score | The standing effect survives; the shock tax does not. | source-verified |
| Ledger / NAV settlement | No extra postings on expiry; existing orders keep their settled prepaid cost; `computeNav` (`scoring.ts:1141`) reads current state | Expiry only changes future quotes/orders. | source-verified |

## Findings touching this stage

- No High/Medium expiry defect found.
- Related: **SSH-06 (Low)** — the annual supply-shock roll uses the raw stored multiplier rather
  than the difficulty-derived one, so hard/stress roll at standard frequency.

## Fixed-seed probe plan (not executed)

- Seed `shock-hedger-1`, ruleset `realism_v1`, standard opening farm, 365-day horizon.
- Would check: on and after `expiresDay`, `get_input_market` reports `priceMultiplier: 1` and
  no shock in `activeShocks`; `get_reputation` still reports the credited standing score after
  the year boundary; a new order no longer pays the shock price.
- **Not run** — no operator authorization for a dispatcher probe.
