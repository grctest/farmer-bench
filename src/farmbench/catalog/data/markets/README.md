# Market Catalog

| File                           | Purpose                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------ |
| [markets.json](./markets.json) | Defines reference commodity prices, channels, and market delivery constraints. |

`catalog/markets.ts` validates these records against the crop registry. `engine/markets.ts` and the market tools consume them as starting/reference data; dynamic market behavior remains subject to the progress and calibration notes in the programming plan.

**Plan fit:** [Plan 24 §10](../../../../../plans/24-canonical-spec.md), Plan 07, and [Plan 17 §5](../../../../../plans/17-implementation-spec.md).
