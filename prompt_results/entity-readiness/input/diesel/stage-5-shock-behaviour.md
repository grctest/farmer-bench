# Stage 5 — Shock behaviour

A fuel price or rationing shock must expire on its end date and must not keep taxing later quotes or deliveries.

## Verdict

**Functional (source-verified).** The live quote and rationing read paths pre-filter with `activeSupplyShocks`, which rejects records at/after their expiry date, and the `supplyShocks` tick marks them expired. A price shock is floored at a multiplier of 1 (never a discount). One Low robustness gap remains: `supplyShockRationingPct` itself accepts raw records and does not take the clock, so a direct caller must pre-filter (D-09).

## Evidence matrix

| Check | Result | Evidence class | Exact source | Notes |
| --- | --- | --- | --- | --- |
| Shock has explicit start/expiry dates | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord` | Stamps `startedYearIndex/Day`, `expiresYearIndex/Day`, `status: 'active'`. |
| Expiry is on the end date | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#supplyShockExpired` | Expired when clock year is later or same year and `day >= expiresDay`; inclusive end date is excluded from active. |
| Active filter used by the diesel quote | pass | source-verified | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks` | `dieselQuoteCentsPerL` passes `activeSupplyShocks(records, { yearIndex, day })` into `supplyShockPriceMultiplier`, so a past shock cannot tax a later quote. |
| Expiry sweep persists status | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks`, `#expireSupplyShocks` | Every tick maps expired active records to `status: 'expired'`; `createSupplyShockSystem` runs in the `supplyShocks` tick slot after `markets` and before `competitors`. |
| Price shock can only raise a price | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` | Multiplies active matching shocks and floors at 1. |
| Rationing uses the tightest active cap | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`; `src/farmbench/engine/input-market.ts#placeInputOrder` | `placeInputOrder` computes `activeShocks` then calls `supplyShockRationingPct(activeShocks, category)`. |
| Rationing helper guards expiry itself | fail (low) | source-verified | `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct` | It checks only `status === 'active'`, not `supplyShockExpired`; a raw-record caller could read an expired-but-not-yet-swept shock. All current callers pass active records. (D-09) |
| Fuel deliveries revalidated on a new shock | pass | source-verified | `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` | Fuel orders (`fuel_delivery`, or `productId === 'diesel'`) are rationed to the active cap, the prepaid amount is refunded via `prepaid_expenses`, and a `FUEL_RATIONED` notice is written. |
| Triggered shock cannot keep taxing later quotes | pass | source-verified | `supply-shocks.ts#advanceSupplyShocks`, `machinery.ts#dieselQuoteCentsPerL`, `market-rhythm.ts#supplyShockReadContext` | After the expiry tick the record is `expired` and the active list is empty; the quote falls back to catalog + macro. |

## Operational trace

| Layer | Source symbol / record |
| --- | --- |
| Public tool | `refuel` (quote at call time), `order_input` (quote + rationing), `get_observation` (quote + pending deliveries), `get_input_market` (shock ids, applied multiplier) |
| Handler | `refuelToolEntry` → `dieselQuoteCentsPerL`; `order_input` → `placeInputOrder`; both call `activeSupplyShocks` |
| Mutation | `supplyShocks.records[].status` active → expired; scheduled fuel/input orders reduced with a `prepaid_expenses` refund on a newly started shock |
| Tick / Night caller | `createSupplyShockSystem` runs `advanceSupplyShocks` in the `supplyShocks` tick slot each tick (after `markets`); the expiry is therefore observed on the shock's end-date tick, not only at Night |
| Observation | `SUPPLY_SHOCK_STARTED`, `SUPPLY_SHOCK_EXPIRED`, `FUEL_RATIONED` notices; `get_observation.fuel.quoteCentsPerL`; `get_input_market` shock ids/multiplier/rationing |
| Ledger effect | Active rationing refunds the prepaid delta (`cash` debit / `prepaid_expenses` credit); price shocks only change the quote, no ledger posting |
| Exact symbols | `src/farmbench/engine/supply-shocks.ts#supplyShockExpired`, `#activeSupplyShocks`, `#expireSupplyShocks`, `#supplyShockPriceMultiplier`, `#supplyShockRationingPct`, `#advanceSupplyShocks`, `#revalidateSupplyShockExposure`, `#createSupplyShockSystem`; `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` |
| Evidence class | source-verified |

## Gate decision

- **Repeatable and economical:** pass — an expired shock cannot keep taxing later quotes; a second delivery re-quotes from the current active set.
- **Residual robustness:** D-09 (Low) — the rationing helper relies on caller filtering.

## Findings tied to this stage

- **D-09** (Low) — `supplyShockRationingPct` has no clock guard.
