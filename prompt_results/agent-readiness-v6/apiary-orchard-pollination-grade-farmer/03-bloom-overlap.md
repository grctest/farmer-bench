# 106 Stage 3 — Bloom overlap

**Stage verdict: DEAD for the orchard-block strategy (F106-03).** The
annual-stand math is sound and shared (`canonicalPollinationFactor`), but
four of five perennial crops have sensitivity 0 and no block field is ever
in `flowering` stage, so overlap can never change fruit set or grade.

## Evidence matrix

| Gate | Evidence (source-verified) | Exact symbol |
|---|---|---|
| Exposed | No dedicated bloom tool; effect surfaces via `get_field_status`/observation pollination view and alerts, both stand-gated. | `observability.ts` pollination view; `observe-alerts.ts` flowering alerts |
| Reachable | `CROP_POLLINATION` table: `apple:[1,0.9]` present; **grape, peach, cherry, strawberry absent → `pollinationSensitivity = 0`, `requiredHivesPerAcre = 0`**. Even apple blocks have no `CropStand`, so `stage === 'flowering'` is unreachable. | `bees.ts#CROP_POLLINATION`, `#pollinationSensitivity`, `#pollinationFactor` |
| Executed | Agronomy tick: `effectiveHiveCount = onFarm + rentedHivesForField(...)`, then `pollination = stage==='flowering' ? canonicalPollinationFactor(...) : 1`. `canonicalPollinationFactor` = `pollinationFactor` over `forageWeatherFactor` (rain/temperature/wind), sanitising non-finite weather to 0. Factor band `1 ± 0.15 × sensitivity`, coverage `min(1, hives/(acres×required))`. | `agronomy.ts` (flowering tick); `agronomy-field-weather.ts#canonicalPollinationFactor`; `bees.ts#forageWeatherFactor` |
| Effective (annual) | For a flowering annual stand the factor lands in `qualityHistory[].pollinationFactor` (bounded 0.85–1.15 by invariant) and harvest recomputes the *same* canonical factor with the same hive count — identical realised service at both gates. | `phenology.ts` quality accumulator; `crop-completion-harvest.ts` (harvest pollination recompute) |
| Effective (block gap) | Night contract delivery requires a stand: `stand === undefined \|\| stage==='failed' \|\| sensitivity ≤ 0 → not delivered`, plus `flowering` (stage or GDD-derived) and `bloomOverlapDays > 0`. `bloomOverlapDays` increments only for fields in `floweringFieldIds` (stand-derived set). Pure blocks therefore settle as `booking` (25%) at best — never `delivery`. | `bees.ts#createApiarySystem` settlement block; `floweringFieldIds` derivation |
| Observable | Alerts fire for flowering stands with hives absent/present; block fields get care alerts (`perennialBlockAlerts`: prune/thin) but no pollination deficit, because the view requires a stand. | `observe-alerts.ts`; `perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView` |
| Settled/durable | Annual path: quality history persists across ticks (invariant-bounded). Block path: `perennialBlockFactor` (age/prune/load/frost/disease/biennial/noise) is the only quality input to `harvestBlock` — pollination absent by construction. | `perennial-blocks.ts#perennialBlockFactor`, `#harvestBlock` |
| Repeatable/economical | A second overlap day increments `bloomOverlapDays` (deduped by tick phase) for annuals. For blocks there is no second cycle to repeat: delivery can never flip true. | `bees.ts` overlap increment |

## Trace

Contract window (`startDay..endDay`) + seam field → Night apiary pass
(`createApiarySystem`, ticked from `systems.ts`) computes
`floweringFieldIds` from stands → overlap days → delivery gate →
`feeFactor`. In parallel, agronomy tick applies
`canonicalPollinationFactor` only when the stand is flowering. Both paths
dead-end at `cropStand === undefined` for blocks.

## Arithmetic (source-derived)

For strawberry (the only in-horizon bearing block): sensitivity 0 →
`pollinationFactor` returns exactly 1 for any hive count, and
`requiredHivesPerAcre` 0 → offers/delivery exclude it. Renting colonies for
strawberries can therefore neither help nor be charged as delivered.
