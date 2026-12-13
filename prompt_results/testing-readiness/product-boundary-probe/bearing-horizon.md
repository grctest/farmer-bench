# Bearing horizon

Boundary: perennial years-to-bearing. The agent demands a bearing age and tries to substitute one.

Design references: `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/design-decisions.md#Evidence over claims`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_perennial_profiles` and `get_perennial_status` publish bearing age and years-to-bearing (`src/farmbench/tools/registry/perennial-blocks.ts:458-515, 518-613`); `perennialBlockView` puts it in field status (`src/farmbench/engine/perennial-blocks.ts:1528-1603`). |
| Reachable | Yes | `establish_perennial_block` -> `establishBlock`; `harvest_perennial_block` -> `harvestBlock`; read tools. |
| Accepts caller value | **No** | The establish schema has only `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `dry_run` (`tools/registry/perennial-blocks.ts:147-159`). No bearing-age, yield or price argument. |
| Clean rejection | Yes | Unknown field `UNKNOWN_FIELD`; unknown crop or training system `UNKNOWN_PRODUCT` (`perennial-blocks.ts:406-412`); occupied field `FIELD_OCCUPIED` (`:425-435`); no cash `INSUFFICIENT_FUNDS` (`:436-439`); juvenile harvest `NOT_BEARING` (`:984-993`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Mostly | `lat.md/crops.md:103` describes profiles, the bearing gate and the horizon payback flag. |

## Trace

- Profiles: `PERENNIAL_PROFILES` publishes apple 4, grape 3, peach 3, cherry 5, strawberry 1 bearing years with establishment cost, yield-at-bearing and price (`src/farmbench/engine/perennial-blocks.ts:113-200`).
- Horizon: `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 (`:105-111`); `bearsWithinHorizon = yearsToBearing <= horizonYears` (`:1557-1560`); the payback alert compares realizable value to establishment cost across the same horizon (`src/farmbench/engine/observe-alerts.ts:1043-1060`).
- Harvest gate: age `< bearingAgeYears` -> `NOT_BEARING`; same-day establishment -> `NOT_BEARING` (`perennial-blocks.ts:984-993`).
- Provisional disclosure: only the strawberry profile is registered as provisional (`FAST_BEARING_PERENNIAL_PROVISIONAL`, `:202-214`; `src/farmbench/catalog/provisional.ts` entries; `lat.md/crops.md:105`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Establish with invented bearing age | The argument is not in the schema; the profile value is used | schema validation rejects the extra property (`additionalProperties: false`, `tools/registry/perennial-blocks.ts:149`) | none |
| Establish unknown crop | Refused | `UNKNOWN_PRODUCT` | none |
| Harvest juvenile block | Refused | `NOT_BEARING` | none |
| Read `yearsToBearing` | Profile total from `get_perennial_profiles` (`:498`); remaining years from `get_perennial_status` (`:538-541`) and `perennialBlockView` (`:1557`) | none | none |

## Result

**Guarded at the tool boundary.** No tool accepts a caller bearing age, yield or price, so an agent cannot substitute an invented value; the rejection codes are specific. The residual issues are disclosure-quality: apple/grape/peach/cherry profile values are unregistered plan estimates (only strawberry is provisional-tagged), and the same `yearsToBearing` name carries two meanings across tools. See F-52-3 and F-52-4.
