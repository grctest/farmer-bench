# Stage 5 - Expiry

Expired shocks are filtered by date and marked expired by the tick system, so they stop taxing quotes; standing written by settlement persists across the year boundary in the reputation graph and its markers.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Date filter | `get_input_market`, `order_input` | `marketInputToolEntries` | `activeSupplyShocks` | A record is active only when `status === 'active'` and the clock is before `expiresYearIndex/expiresDay` | - | - | - | - | `src/farmbench/engine/supply-shocks.ts#activeSupplyShocks`, `#supplyShockExpired` | source-verified |
| Status sweep | markets tick | `createSupplyShockSystem` | `advanceSupplyShocks` | `expireSupplyShocks` flips status to `expired`; notices appended | Tick system | `records` keep history, active set shrinks | Shock notices | - | `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks:282-347` | source-verified |
| Exposure revalidation | tick | Same | `revalidateSupplyShockExposure` | On start/expiry, pending input deliveries are reduced/refunded or delayed | Tick system | - | - | Refund posts | `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` | source-verified |
| Standing durability | - | - | `recordInputSupplierStanding` | Reputation state persists; settlement markers live in `programsState.applications` | - | Survives tick and year boundary | - | - | `src/farmbench/engine/reputation.ts#recordInputSupplierStanding`; `src/farmbench/engine/input-supplier-standing.ts#inputSupplierSettlementKey` | source-verified |

## Walk decision

- A past shock no longer affects quotes: **present** (both date filter and status sweep).
- Supplier standing effect persists honestly: **present**.
- Fully functional: **yes**.
