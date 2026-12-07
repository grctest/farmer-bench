# Stage 04 - Weather and climate: good and bad (sugar beet)

**Stage question:** Does sugar beet grow on its 4.4/30 C GDD basis to 1,550 C-days, gate on 4 C soil, suffer crusting, waterlogging, ET deficit, heat, hail and early hard frost before Nov 15, and are defoliation and frost protection real gates rather than notices?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Observation / field status. |
| Reachable | Pass | source-verified | Phase `'*'`. |
| Executed | Pass | source-verified | Weather advances stand daily. |
| Effective | Pass | source-verified | Stress reaches quality/yield. |
| Observable & recoverable | Pass | source-verified | Alerts and clamp status. |
| Settled & durable | Pass | source-verified | Daily quality persists. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| GDD 4.4/30, 1,550 | `sugar_beet.json:4-11`; `crop-zones.ts:149` | source-verified | confirmed |
| Daily GDD | `phenology.ts#gddForDay` | source-verified | confirmed |
| Stage from GDD | `#stageForGdd`, `#stageForStandGdd` | source-verified | confirmed |
| Stand advances | `#advanceStandDayWithClimate`, `#effectiveGddForDay`, `#photoperiodFactor` | source-verified | confirmed |
| Soil-temp gate 4 C | `timing-curves.ts:409-418` `PLANTING_SLOPES.sugar_beet.minSoilTempC`; `#soilTemperatureGate` | source-verified | confirmed |
| Crusting | `timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`, `#replantTriggered`, `#replantEconomics` | source-verified | confirmed |
| Water stress (live) | `yield.ts#WATER_STRESS_KY`, `#etDeficitYieldFactor` (sugar beet Ky 1.00 in calibration) | source-verified | confirmed |
| Heat/frost | `agronomy.ts` thermal quality `heatStressFactor`/`frostStressFactor` | source-required | confirmed |
| Frost protection for clamp | `crop-quality.ts#rootFrostExposureLossPct`; `#protectClampLot` | source-verified | confirmed |
| Water sensitivity peak midsummer canopy | `sugar_beet.json:73-74` | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `get_field_status` / `get_observation`; `spray_field`, `manage_storage`.
2. **Schema** - weather reads, orders.
3. **Handler** - field projection; spray/storage handlers.
4. **Engine mutation** - daily advance; frost exposure at Night.
5. **Scheduler/Night** - nightly weather passes.
6. **Observation** - stage, stress, clamp status.
7. **Ledger/NAV** - spray/storage costs.
8. **Invariants** - quality clamped `[0,1]`.

## Source-verified specifics

- Sugar beet's upper GDD bound is 30 C and base 4.4 C, giving the second-highest thermal requirement in the catalog (1,550 C-days).
- No `CROP_SPRAY_WINDOWS` entry exists for sugar beet (`pests.ts:1250-1280` covers dry_bean, barley, potato). The prompt asks for defoliator scheduling and frost protection as gates; frost protection is a storage-order gate (`protectClampLot`), while defoliation is folded into the `beet_defoliator_lifter` harvest rather than a separate spray window. This is a modelling choice, recorded, not a crash.
- `predictedFloweringDayFor` is a generic projection; sugar beet has no bolt-heat analogue field located. Recorded as uncertainty.

## Gaps

- No probe that early hard frost ends the harvest or that a frozen clamp rots faster (source shows the multipliers).
- Fahrenheit x1.8 documented, not executed.
