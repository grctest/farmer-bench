# Stage 1 - Orientation

Source-only: no seed, no probe. Claims **source-verified**.

Tools: `get_crop_protection_label` (`w3-read-tools.ts:224`), `get_field_status` (`observability.ts:1.5`), `get_observation`, `get_drift_risk` (`community.ts:1864`), `scout_field` (`field-work.ts:698`).

| Needed before booking | Source | Visible? |
| --- | --- | --- |
| Crop/stage | `get_field_status` field stand (`stage`, `cropId`); `scout_field` readings | Yes |
| Product inventory | `get_inventory` / field status; the spray create gate checks matching `L` lots and returns `QUEUED` with `missingL` and `enablingTool: order_input` | Yes |
| Rate units | `get_crop_protection_label` publishes the label (`maxRateLPerAcre` etc.); `spray_field` takes `rateLPerAcre` | Yes (unit-name drift in LA-6) |
| Wind | The gate derives `windMph` from `dailyWeather` (`work-order-label-checks.ts`), not from a caller value; forecast/observation weather is available through observation | Yes |
| Buffer distance | Derived from the nearest sensitive neighbour or `field.distanceToWaterM` (`sprayLegalContextWithBuffer`), overridable by a caller `bufferM` (LA-1) | Partial |
| Bloom/pollinators | Derived from the field stage and apiary presence in the gate; apiary contracts named in the pollinator-adjacency warning | Yes |
| PHI/REI/plant-back clocks | Derived from a pending harvest order, `field.rei.untilTick` and `field.plantBackAppliedDay/Year`; published by status | Yes |
| Resistance | `fieldMoaResistance` readout (`get_field_status`) and the same-mode spray record | Yes |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial (buffer override), Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - orientation is strong, but the buffer input is caller-trusted.
