# Stage 2 — Site and soil: best and worst ground

## Verdict: Partially functional (source-verified)

The soil, trafficability, compaction, stone, rotation, shared-Sclerotinia,
mulch and residue mechanics are wired and observable. The hive-guidance leg
is present only as a bulletin/`manage_bees` hint and requires an owned apiary.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Soil-class ceiling | `get_field_status` `soilClass`, guide | `soilClassYieldMultiplier` in `applyPlantCompletion` | planting completion | stand `yieldPotentialPerAcre` | status `soilClassMultiplier` | yield ceiling | `engine/soil-grading.ts#soilClassYieldMultiplier` | source-verified |
| pH / lime | `get_field_status`, `get_nutrient_status` | `phQualityFactor`, `soilGradingQualityFactor` | agronomy daily quality + harvest | `soil.ph`, lime stamp | `limeStatus`, `soilGrading` explain limiter | `quality.valueFactor` / grade | `engine/soil.ts#phQualityFactor`, `engine/soil-grading.ts#limeStaleStatus` | source-verified |
| Trafficability | `plant_field`, `till` orders, `get_field_status` | `soilTrafficabilityReason` / `isTrafficable` | order creation + agronomy GDD gate | field soil saturation | `trafficabilityReason` | refuses order with `FIELD_NOT_TRAFFICABLE` | `engine/soil.ts#isTrafficable`, `engine/soil.ts#soilTrafficabilityReason` | source-verified |
| Compaction | `get_field_status`, guide | `compactionAfterPass` → `field.compaction`; `plowPenaltyFactor` 0.85 | planting/till completion | `field.compaction`, `plowRequiredNext` | `plowRequiredAlert` | yield haircut / till clearing | `engine/soil-grading.ts#compactionUplift`, `engine/crop-completion.ts#applyPlantCompletion` | source-verified |
| Stone penalty | `get_field_status` | `isStoneSensitiveCrop('sunflower')` true; `stoneDockageSensitivityForCrop` 0.7 | harvest completion | lot `birdDamagePct`, stone dockage share | stone load readout | dockage deducted from value | `engine/soil-grading.ts#isStoneSensitiveCrop`, `engine/crop-completion-harvest.ts` | source-verified |
| Per-field weather | `get_field_status` forecast | `fieldWeatherProfileForField` / `weatherForField` | weather + agronomy | field weather profile | frost/hail/rain readouts | modelled in crop quality | `engine/weather.ts#weatherForField` | source-verified |
| Mulch / no-till | `get_field_status` residue | `MULCH_BONUS_CROPS` has `sunflower`; `mulchBeforeTill` bonus | planting completion | `lastMulchDay`, `lastTillageDay` | `mulchCarry` advisory | `establishmentBonusPct` +2.5% | `engine/timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Rotation interval | `plant_field` warnings, `get_field_status` | `ROTATION_INTERVAL_YEARS.sunflower = 2`; `refinedRotationQualityFactor` | planting completion | `fieldHistory` (4 seasons) | `rotationPathogenPressure`, warnings | managementQuality in daily quality | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | source-verified |
| Shared Sclerotinia | `get_field_status` | `ROTATION_PATHOGEN_HOST_GROUPS` groups `sunflower`, `dry_bean`, `canola`; `rotationPathogenPressure` | agronomy daily quality | field history + inoculum | `rotationPathogenPressure`, `sclerotiniaPressure` | `-0.08 × pressure` quality | `engine/crop-quality.ts#rotationPathogenPressure` | source-verified |
| Favourable rotation | `get_crop_guide`, status | `refinedRotationQualityFactor` +2% after legume | agronomy daily quality | field history | guide | quality factor | `engine/crop-quality.ts#refinedRotationQualityFactor` | source-verified |
| Stubble residue | harvest | `stubble_crop` flag → `STUBBLE_RESIDUE_FRACTION 0.9` | harvest completion | `residueKgHa` / field stubble | status | residue carry | `engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Hive guidance | `get_crop_guide` bulletin | `oilseedPollination` note + `manage_bees` hint | — | — | status pollination block at bloom | yield via pollination factor | `tools/registry/observability.ts` (`oilseedPollination`) | source-verified |

## End-to-end trace

- **Exposed.** `plant_field` (field-work registry, `phase: '*'`) calls the
  planting work-order builder; `get_field_status` (`observe`, `*`) publishes
  soil class, compaction, seedbed, lime, trafficability, per-field weather,
  `rotationPathogenPressure`, `sclerotiniaPressure`, hail/frost damage,
  stone load and `soilGrading` explain terms.
- **Executed.** `applyPlantCompletion` reads `soilClassYieldMultiplier` and
  multiplies the catalog yield ceiling, reads `plowRequiredNext` (0.85
  penalty) and the mulch-before-till stamp, and `compactionAfterPass` writes
  `field.compaction`. `applyFieldOperationCompletion` settles lime pH
  correction through `acidificationPhDelta` and stores the lime stamp.
- **Trafficability.** Both the whole-field and zoned planting builders call
  `soilTrafficabilityReason(field.soil)` and return `FIELD_NOT_TRAFFICABLE`
  with the reason; the agronomy tick does not accrue GDD on an untrafficable
  seedbed. `tillageSystemForbids(field, 'till')` makes a no-till field refuse
  a `till` order (`tools/registry-work-orders.ts`, line 992).
- **Rotation.** `ROTATION_INTERVAL_YEARS.sunflower === 2`.
  `rotationPathogenPressure` resolves the `sclerotinia` host group plus the
  crop interval, so a preceding `dry_bean` or `sunflower` increases pressure.
  `refinedRotationQualityFactor` charges the interval penalty and the
  soilborne/weed pressure, and returns a +2% quality credit after a legume
  (sunflower is not in the ineligible set, which only excludes canola). The
  factor is applied to `managementQuality` in the agronomy tick, so it
  compounds into the daily quality product and the harvest value.
- **Residue.** `crop.flags.includes('stubble_crop')` selects the 0.9 stubble
  residue fraction at harvest; `MULCH_BONUS_CROPS` contains `sunflower` so a
  mulch-before-till stamp earns the +2.5% establishment leg.
- **Observability.** `get_field_status` emits `rotationPathogenPressure` and
  `sclerotiniaPressure` (when `sclerotiniaAffectsCrop`), and the guide
  publishes the hive action line. Before flowering, however, the per-field
  pollination requirement is not yet published (finding F-07).

## Findings (this stage)

- F-07 (Medium): pre-bloom hive requirement is hidden.
- F-03 (High): the advertised hive action has no rent-in path.

## Stage conclusion

Best-ground / worst-ground soil behaviour is modelled and visible. The
pollination-hive decision is the weak point: the guide says "place hives"
but the only reachable mechanism is the farm's own apiary.

