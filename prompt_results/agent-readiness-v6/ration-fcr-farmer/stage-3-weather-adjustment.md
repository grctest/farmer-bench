# Stage 3 - Weather adjustment (water, heat intake)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=water` and `manage_water` (fill/test/treat/thaw/repair, optional `troughSpaces`, `flowLpm`, `heated`) are registered once; `get_winter_ration` is the thermal read. |
| Reachable | pass | Water system must exist; `repair_infrastructure_asset` is the recovery path for a failed `water_system`. |
| Executed | pass | `src/farmbench/engine/livestock-ration.ts#sizeWater` sizes delivery from head/weather with `sizingShare` plus a flat trough penalty; `#heatIntakeFactor` reduces intake at high heat. |
| Effective | pass | `waterFreezeFraction` and heat factors feed `src/farmbench/engine/livestock-reserves.ts` and the herd tick. |
| Observable / recoverable | pass | `get_winter_ration` publishes thermal bands; a failed pump/trough is named with its repair tool. |
| Settled / durable | pass | Water treatment costs post; frozen fractions persist. |
| Repeatable / economical | pass | Per-day recomputation. |

## Trace

- Tools: `manage_livestock {action:'water'}`, `manage_water`, `get_winter_ration`.
- Registration: livestock registry, foundation/inputs registry, observe.
- Engine: `sizeWater`, `heatIntakeFactor`, `thermalBandsForDay`, `waterFreezeFraction`.
- Night caller: `advanceHerdForTick` (reserves/thirst tiers).
- Persisted state: water system condition, trough state, reserves.
- Observation/alert: winter ration read.
- Ledger/NAV: water treatment/repair costs.
- Exact symbols as above.

## Notes

No defect found. `sizeWater`'s split (sizing share + flat penalty) is the narrowed RF-07 behavior.
