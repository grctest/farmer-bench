# Stage 5 — Shock behaviour

Question: does a rationing or price shock expire on its end date and stop taxing
later quotes?

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| E — Exposed | Pass | `createSupplyShockSystem` is always registered; `get_input_market` and `get_observation` disclose shocks/quotes. |
| R — Reachable | Pass | Seeded annual shock lottery with catalog definitions and `realism_v1` frequency multiplier. |
| X — Executed | Pass | `advanceSupplyShocks` expires records and posts start/expiry notices; pending orders are revalidated. |
| F — Effective | **Partial** | Price shock is active-only and expires; active rationing does not cap newly placed fuel deliveries (D-08). |
| O — Observable | Pass | `SUPPLY_SHOCK_STARTED`, `SUPPLY_SHOCK_EXPIRED`, `FUEL_RATIONED` notices; days-remaining readouts. |
| S — Settled | Pass | Rationing refund posts `cash` debit / `prepaid_expenses` credit once per order id. |
| P — Repeatable | **Partial** | Expiry is deterministic; a stale rationing cap cannot persist, but a live one is not applied to new orders. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Shock expires at `expiresYearIndex`/`expiresDay` (inclusive end passed) | `src/farmbench/engine/supply-shocks.ts#supplyShockExpired:76-85` | source-verified |
| Active set requires `status === 'active'` and not expired | `supply-shocks.ts#activeSupplyShocks:88-96`, `#expireSupplyShocks:99-108` | source-verified |
| Price multiplier stacks but is floored at 1; rationing takes tightest cap | `supply-shocks.ts#supplyShockPriceMultiplier:113-124`, `#supplyShockRationingPct:143-155` | source-verified |
| System is registered and calls `advanceSupplyShocks` on the tick | `supply-shocks.ts#createSupplyShockSystem:352-377`, `engine/systems.ts:101-104` | source-verified |
| Diesel quote uses the active set only | `machinery.ts#dieselQuoteCentsPerL:1432-1441` | source-verified |
| Pending fuel orders are rationed when a shock newly starts; refund posted once | `supply-shocks.ts#revalidateSupplyShockExposure:428-513` (`FUEL_RATIONED` at `:500`) | source-verified |
| Expiry notices are idempotent per shock id | `supply-shocks.ts:629-650` (`SUPPLY_SHOCK_EXPIRED`) | source-verified |
| Rationed availability is disclosed on `get_input_market` | `tools/registry/market-input-quote.ts:134-157` | source-verified |
| Delivery tool never consults rationing when scheduling a new order | `tools/registry/machinery-logistics.ts#scheduleFuelDelivery:1241-1320`, `#orderYardFuel:1323-1398` | source-verified |
| Prior audit recorded active-only shock expiry as live | prior `stages.md`/`findings-and-fixes.md` | historical |

## Complete trace

- **Public tool:** `refuel` (price leg reads `dieselCentsPerL` from active shocks); `get_input_market` (advisory rationed availability); `observe` notices.
- **Handler / mutation:** `createSupplyShockSystem.run` → `advanceSupplyShocks` (`supply-shocks.ts:360-374`) rewrites `state.supplyShocks.records` statuses and revalidates pending `fuel_delivery` items; `refuel`→`scheduleFuelDelivery` does not apply rationing (D-08).
- **Night / system caller:** registered in `engine/systems.ts` and runs on the market/tick system chain; `deliverDueFuel` on the following Morning adds the (possibly rationed) litres.
- **Observation:** `SUPPLY_SHOCK_STARTED` / `SUPPLY_SHOCK_EXPIRED` / `FUEL_RATIONED` notices (`supply-shocks.ts:629-650`, `:492-504`), `marketEventReadout`-style days-remaining in `get_input_market`; `get_observation.fuel.quoteCentsPerL` reflects the active multiplier.
- **Ledger effect:** price shock changes the quoted cents only; rationing refund posts `cash` debit / `prepaid_expenses` credit (`supply-shocks.ts:475-489`) for the reduced quantity.
- **Exact authority symbols:** `supply-shocks.ts#supplyShockExpired`, `#activeSupplyShocks`, `#expireSupplyShocks`, `#supplyShockRationingPct`, `#revalidateSupplyShockExposure`, `machinery.ts#dieselQuoteCentsPerL`.

## Findings touching this stage

- **D-08 (Medium):** `revalidateSupplyShockExposure` is called only when at least one shock newly `started` or `expired` (`supply-shocks.ts:338-345`) and only for `startedCategories` (`:444`). A rationing shock already active when the agent places a delivery never caps that new order, because `refuel`→`scheduleFuelDelivery`/`orderYardFuel` never call `supplyShockRationingPct`. The advisory `get_input_market` therefore promises a rationed availability the settlement path does not enforce. Exact fix and regression scenarios in `findings-and-fixes.md`.

## Resolved since prior audit

Active-only shock expiry and the absence of stale post-expiry taxation were
re-derived as live and are not re-reported as open.
