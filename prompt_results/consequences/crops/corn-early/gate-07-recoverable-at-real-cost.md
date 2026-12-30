# Gate 7 — Recoverable at real cost

**Verdict: Partial** (source-verified; no runtime probe). Replant, spray, drying/aeration and disposal exist with real charges, but thin-stand replant is unreachable for `corn_early` because `REPLANT_TRIGGERS` has no entry for the hybrid.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Recovery | Public tool | Cost | Bounded once? | Residual damage |
|---|---|---|---|---|
| Replant failed stand | `plant_field` with `replant: true` | `provisionalCropSeedCostCents` + fuel/labour (engine variety seed cost 9,408¢/ac) | `replant` effect data; one completion per order | earlier-window penalty + stand lost |
| Replant thinned/crusted stand | `plant_field` (`replant: true`) requires `replantRecommended === true` | same | **unreachable for `corn_early`** (F-1) | — |
| Corrective fungicide | `spray_field` | chemical + labour + fuel | completed spray sets `recentFungicide`, `infectionPressure × 0.3` | residual infection already persisted |
| Drying / aeration | `store_grain` + `manage_storage` (fan/aeration) | drying fee 4–8¢/bu, shrink 1.3–1.4% from `grain-handling.json` | one drying per lot move; `binEntryAllowed` gate | over-drying / handling loss |
| Disposal / feed / donation | `sell_grain` feed/donation outlet | transport/opportunity cost | outlet payment once | standing/grade may refuse |
| Terminate failed stand | `terminate_crop` | work-order cost | `terminationAllowedForStand` only failed/cover | stand removed, no harvest |

## The `corn_early` replant defect (F-1)

- `src/farmbench/engine/timing-curves.ts`: `REPLANT_TRIGGERS` contains `corn`, `soybean`, `oats`, `barley`, `pumpkin`, `canola`, `potato`, `sugar_beet` — **not `corn_early`**.
- `src/farmbench/engine/crop-zones.ts#cropWeatherStress`:
  ```
  const replantRecommended =
    stand !== undefined && emergedPlants !== undefined &&
    hasReplantTriggerForCrop(stand.cropId)
      ? replantTriggered(...)
      : false;
  ```
  → always `false` for `corn_early`.
- `src/farmbench/engine/agronomy.ts` persists `replantRecommended` into `CropStandTelemetry`, so the stand field is always `false`.
- `src/farmbench/tools/registry-work-order-planting.ts`:
  ```
  const failedStand =
    field.cropStand?.stage === 'failed' ||
    field.cropStand?.replantRecommended === true;
  if (field.cropStand !== undefined && !failedStand) return FIELD_OCCUPIED;
  ```
  → a crusted/thinned `corn_early` stand (not `failed`) blocks `plant_field`; the agent cannot pay to replant.
- `src/farmbench/tools/registry/observability.ts#getReplantAdvice`: returns `cropId: null` and `replantRecommended: false` when `Object.hasOwn(REPLANT_TRIGGERS, 'corn_early')` is false.

## Recovery arithmetic (source-derived)

- Failed-stand replant: seed cost from `provisionalCropSeedCostCents` (10% of 195 × 460 = 8,970¢/ac) or engine variety 9,408¢/ac, plus machinery/labour; a second planting inherits the late planting fitness (penalty), so late replant cannot recover the frost escape.
- Fungicide: `treatmentCostCentsPerAcre` 3,000¢ for `gray_leaf_spot`; efficacy 0.65.
- Drying fee: grain-handling fee 4–8¢/bu; shrink 1.3–1.4%.

## Verdict

Recoverable at real cost: **Partial**. Spray, drying/aeration, disposal and failed-stand replant are source-verified and charged once; thin-stand replant is unreachable (F-1).
