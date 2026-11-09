# Market Catalog

| File                           | Purpose                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------ |
| [markets.json](./markets.json) | Defines reference commodity prices, channels, and market delivery constraints. |

`catalog/markets.ts` validates these records against the crop registry. `engine/markets.ts` and the market tools consume them as starting/reference data; dynamic market behavior remains subject to the progress and calibration notes in the programming plan.

**Plan fit:** [Plan 24 §10](../../../../../plans/24-canonical-spec.md), Plan 07, and [Plan 17 §5](../../../../../plans/17-implementation-spec.md).

## Direct channels

Channels of type `direct` are sold through `sell_direct`, not forward contracts.
They may carry a headline `price_premium_pct` over spot, a `daily_capacity_units`
volume cap, `labour_minutes_per_unit` packing effort and an optional
`requires_certification`. The engine scales the premium by the buyer standing
and records capacity use per crop day. Values are provisional estimates.
