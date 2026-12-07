# Stage 2 - Acquisition

The agent must buy canonical sheep and a guardian dog, order feed/mineral, assign or lease pasture, and respect housing capacity.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:100`), `order_input` (`src/farmbench/tools/registry/inputs.ts:156`), `manage_pasture` (`src/farmbench/tools/registry/field-work.ts:1481`), `lease_pasture` (`src/farmbench/tools/registry/leases.ts:1196`). | source-verified |
| Reachable | Pass | Cash, housing capacity, pasture acreage and species catalog gates run in their handlers. | source-verified |
| Executed | Pass | Purchase/order/pasture actions mutate herd, scheduled input and field pasture state. | source-verified |
| Effective | Pass | `checkHousingCapacity` gates incoming head (`src/farmbench/engine/housing.ts:584`); pasture assignment feeds grazing (`field-work.ts:1481`). | source-verified |
| Observable/recoverable | Pass | Rejections name capacity/cash/enabling tool; `get_herd_status` and `manage_pasture status` disclose state. | source-verified |
| Settled/durable | Pass | Herds, inventory/scheduled orders and pasture acres persist in state. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tools/schema: `buy_livestock`, `order_input`, `manage_pasture`, `lease_pasture`.
- Registration/availability: livestock, inputs, field-work and leases groups.
- Handler: `buy_livestock`; `placeInputOrder` (`src/farmbench/engine/input-market.ts:595`); pasture assign/status/cut.
- Engine mutation: herd creation, scheduled input delivery, field `pastureAcres`/forage.
- Scheduler/Night caller: input delivery on the Morning tick (`input-market.ts:1048`); grazing in the livestock tick.
- Persisted state/invariants: `state.livestock`, `state.scheduled`, field pasture fields.
- Observation/alert: herd status, pasture status.
- Ledger/NAV: livestock purchase and input orders post to cash/inventory/prepaid.
- Source symbol: `src/farmbench/tools/livestock/livestock.ts#buy_livestock`; `src/farmbench/engine/housing.ts#checkHousingCapacity`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Runtime not re-probed.
