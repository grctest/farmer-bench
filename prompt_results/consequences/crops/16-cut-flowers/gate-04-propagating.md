# Gate 4 — Propagating

**Verdict: Partially functional** (source-verified).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `plant_field`, `harvest_field`, `manage_storage`, `build_structure`, `sell_direct`, `update_worker` / `hire_worker`, hive placement |
| Registration / availability predicate | Bee, cooler, labour and buyer capacity are read from persisted state, not caller arguments |
| Handler | `bees.ts#pollinationFactor`, `infrastructure-assets.ts#flowerCoolerCapacityGate`, `labor.ts#postFlowerCutLabour`, `flower-enterprise.ts#flowerDemandHeadroom` |
| Engine mutation | Hive placement changes `effectiveHives` → `pollinationFactor` → `cumulativeQuality`; cooler capacity blocks the next lot; labour postings are keyed per `field:zone:cut`; demand settlement consumes headroom |
| Scheduler / Night caller | `agronomy.ts` daily pollination, `market-system.ts:572` cooler operating cost, `labor-system.ts:566` flower enterprise night notices |
| Persisted state | `extendedSystems.apiary` (hives), `structures[]` (cooler `bunchCapacity`), `inventory[].storageStructureId`, `extendedSystems.flowerDemand.settlements[]`, `extendedSystems.flowerCutLabour.postings[]`, `field.fieldHistory` |
| Observation / alert | `flowerCoolerAlerts` (`COOLER_FULL`, `COOLING_REQUIRED`), hive deficit observation, `FLOWER_SETTLEMENT` notices |
| Recovery action | Add hive, build/repair cooler, hire a crew, `hold_flowers` |
| Buyer / disposal gate | `settle_florist_demand` headroom; `sell_direct` daily channel capacity |
| Ledger / NAV settlement | Cooler cost pool allocated across flower crops by bunch activity (`allocateCents`); cut labour per crop-year-cut; `growingCropValueCents` per stand |
| Exact source symbol | `CROP_POLLINATION.cut_flowers = [0.5, 0.25]` (`pollination-crops.ts:46`), `flowerCoolerCapacityGate` (`infrastructure-assets.ts:564`), `flowerCoolerLoadBunches` (`:430`), `flowerActivityWeights` (`flower-enterprise.ts`) |
| Evidence class | `source-verified` + `committed-artifact` |

## Propagation paths that are live

1. **Bees / hive** — `cut_flowers` is in `CROP_POLLINATION` with 0.5 hives/ac
   and sensitivity 0.25 (`POLLINATION_EFFECT_SENSITIVITY.light`). An unmet hive
   deficit moves `pollinationFactor` as low as 0.9625 (min 1 − 0.15 × 0.25),
   which flows into the daily quality accumulator and therefore into
   `cumulativeQuality` and the harvested grade. A missing hive cannot silently
   become a premium bunch.
2. **Shared cooler capacity** — a second lot that exceeds `bunchCapacity`
   (2,400) is refused with `COOLER_FULL` by `flowerCoolerCapacityGate`, so the
   later lot must sell via `flower_cull` or be disposed. The first lot's hold
   moves the estimate for every other flower crop that shares the cooler.
3. **Cutting crew / labour** — `postFlowerCutLabour` keys by
   `flowerCutPostingKey = ${cropId}:${yearIndex}:${cut}[:scope]` and checks the
   daily shift cap (`OPERATOR_EXHAUSTED`) and PPE (`PPE_REQUIRED`), so a crew
   already at its shift cap blocks a later cut on the same day.
4. **Florist demand headroom** — `settleFloristDemand` consumes the seeded annual
   `floristDemandCapBunches` shared across both flower crops' settlements, so
   `sunflower_flowers` sales reduce the crop's headroom in the same year.
5. **Rotation pathogen pressure** — `ROTATION_PATHOGEN_HOST_GROUPS.cut_flowers =
   'sclerotinia'` (`crop-quality.ts:1767`) groups `cut_flowers` with `sunflower`,
   `dry_bean`, `canola` and `sunflower_flowers`. `rotationPathogenPressure`
   (`:1820`) is consumed by `refinedRotationQualityFactor` (`:712`) with a −8 %
   factor cap and again by `harvestQualityOverlay` (`:1957`), so a sclerotinia
   host predecessor lowers successor stand quality.
6. **Neighbouring fields** — `fieldHistory` is per field; the pressure is
   per-field by design (no shared-field vector). `rotationWeedPressure` is
   likewise per field.

## Propagation gaps

- The flower cooler cost pool is split by bunch activity only *within the
  flower crops*; a grain silo failure does not price a flower lot through
  `failedStorageSpoilageFactor` when the lot is unstamped (F-01 has the same
  root).
- No propagation seam carries a flower stand's disease into a neighbouring
  field: `infectionPressure` is 0 for `cut_flowers` (F-05).
