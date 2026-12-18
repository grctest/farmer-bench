# Stage 5 — Bloom pollination (rent/place hives, change stem set and grade, penalize bloom spray)

**Stage verdict: partially functional** (`FL-01` Medium; `FL-04` Low).

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified** unless marked **historical**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `assess_hive_siting` is a single read-only `apiary` entry (order 75.9, phase `*`) with `enablingTool: manage_bees`. Pollination contracts are handled by `manage_apiary_contracts` (`tools/livestock/registry-apiary-contracts.ts`); hives are established/placed via `manage_bees` (`tools/livestock/apiary.ts#apiaryToolEntries`). There is no `manage_livestock species=apiary` verb — the prompt's “where available” is satisfied by the dedicated apiary tools. | `tools/registry/quotes.ts#assessHiveSitingTool` (1164–1196); `tools/livestock/apiary.ts#apiaryToolEntries`; `tools/livestock/registry-apiary-contracts.ts`; `lat.md/tool-plumbing.md#Bees and apiary` | source-verified |
| Reachable | Hive placement/contract booking requires an existing colony (or a rented apiary) and a stand plan for colonies reserved for paid pollination (`requireStandPlan` → `STAND_PLAN_REQUIRED`, enabling `manage_bees`). `assess_hive_siting` has no prerequisite. | `tools/livestock/registry-apiary-upkeep.ts#requireStandPlan`; `engine/apiary-gates.ts`; `tools/registry/quotes.ts#assessHiveSitingTool` | source-verified |
| Executed | Factors have **live callers**: `requiredHivesPerAcre` is called in `observability.ts` (797), `observe-alerts.ts` (4058), `registry-apiary-contracts.ts` (122); `pollinationFactor` is called through `agronomy-field-weather.ts#canonicalPollinationFactor` from `agronomy.ts` (1401–1412), `crop-completion-harvest.ts#harvestPollinationValueFactor` (230) and `observe-views.ts` (3127); `apiaryBloomActive` is called in `bees.ts` (844, 1270, 1509), `foundation.ts` (791), `registry-livestock-bees-actions.ts` (1598), `observe-views.ts` (729, 4385) and `registry-apiary-contracts.ts` (203); `bloomSprayHiveRisk` is called in `work-order-label-checks.ts` (203), `observability.ts` (798), `observe-alerts.ts` (3478). | `engine/bees.ts#requiredHivesPerAcre`, `#pollinationFactor`, `#apiaryBloomActive`, `#bloomSprayHiveRisk`; `engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `tools/work-order-label-checks.ts` | source-verified |
| Effective | `CROP_POLLINATION` gives `cut_flowers` density 0.5/ac with `light` sensitivity 0.25 and `sunflower_flowers` 0.5/ac with `fs25_boosted` 0.5. A placed/rented hive changes `effectiveHives`, which changes `pollinationFactor` (±3.75% / ±7.5% band) at the flowering tick (feeds `dailyQualityProduct.pollinationFactor` → `cumulativeQuality` → yield and grade value factor) and at harvest (`harvestPollinationValueFactor`). A spray inside bloom is penalized: `harvestBeeHazardFactor` prices the insecticide-at-flowering hazard and `bloomSprayHiveRisk` raises a violation/priced warning through work-order label checks. | `engine/bees.ts#CROP_POLLINATION`, `#POLLINATION_EFFECT_SENSITIVITY`, `#pollinationFactor` (688–713), `#effectiveHives` (781), `#rentedHivesForField` (803); `engine/agronomy.ts` (1393–1412, 2054); `engine/crop-completion-harvest.ts#harvestBeeHazardFactor` (255); `tools/work-order-label-checks.ts` (203) | source-verified |
| Observable/recoverable | `get_field_status`/`get_observation` publish `requiredHivesPerAcre`, `bloomSprayHiveRisk`, `pollinationPct` and `harvestExplainView`; alerts name enabling tools; `assess_hive_siting` returns nearest sensitive neighbour and drift exposure. | `tools/registry/observability.ts` (797–815); `engine/observe.ts#FieldObservation`; `engine/observe-views.ts` (3127–3219); `engine/observe-alerts.ts` (3478) | source-verified |
| Settled/durable | Pollination value is settled through harvest/lot value, not a standalone counter; apiary contracts are validated by `assertApiaryContracts` (settled amount = fee × colonies × booking-fee share, two accepted contracts may not overlap one colony in a season). | `engine/state/invariants-livestock.ts#assertApiaryContracts`; `engine/marketing-contracts.ts` (contract once keys) | source-verified |
| Repeatable/economical | `activePollinationContractColonyIds` re-derives service per year/day; a second season's contracts get fresh keys; guard paths fail with `STAND_PLAN_REQUIRED`, `NOT_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`. | `engine/bees.ts#activePollinationContractColonyIds` (749); `lat.md/tool-domains.md#Bee and apiary actions` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Both flower ids have hive density and sensitivity | source-verified | `bees.ts#CROP_POLLINATION` (637–638) | Pass |
| `requiredHivesPerAcre`/`canonicalPollinationFactor` have live settlement callers | source-verified | `agronomy.ts` (1401), `crop-completion-harvest.ts` (230) | Pass |
| Placed/rented hive changes flower yield | source-verified | `bees.ts#effectiveHives`, `#rentedHivesForField`; `agronomy.ts` (2054) | Pass |
| Bloom spray is penalized | source-verified | `crop-completion-harvest.ts#harvestBeeHazardFactor`; `work-order-label-checks.ts` (203) | Pass |
| `FLOWERING_HEAT_RULES` has flower keys and `floweringHeatGroup` routes them | source-verified | `timing-curves.ts` (657–674), `crop-zones.ts` (1776–1777) | Pass (AUD-02 resolved) |
| Direct florist-grade bloom-heat haircut reaches settlement | source-verified | `flower-quality.ts#flowerHarvestGrade` reads `floweringHotDays`, but `crop-quality.ts#harvestQualityOverlay` (921–932) never passes it | **Fail (`FL-01`)** |
| `BLOOM_CROPS` includes flowers for hive nectar/bloom status | source-verified | `apiary-quality.ts#BLOOM_CROPS` (876–883) omits both flower ids | **Fail (`FL-04`, Low)** |

## Findings touching this stage

- `FL-01` (**Medium**): the explicit hot-day haircut in `flower-quality.ts#flowerHarvestGrade` is unreachable in production because its only caller never passes `floweringHotDays`. Bloom heat still reaches grade *indirectly* via `evaluateCropKillGates#floweringHeatFactor` → `thermalQuality` → `cumulativeQuality`, so this is a partial mechanic, not a core-loop blocker.
- `FL-04` (**Low**): `apiary-quality.ts#BLOOM_CROPS` omits the two flower ids, so `bloomBonusForField` reports `blooming: false` and no 1.25 nectar multiplier for a hive sited on a flower stand. The flower pollination path itself is unaffected; the consequence is confined to honey/forage-side colony accounting.

## Notes on excluded claims

- `WATER_HAUL_CENTS_PER_L` (`bees.ts:97`) and `apiary-quality.ts#driftExposureForPlacement` are the current post-remediation symbols; the former is a priced water-haul charge, the latter is consumed in `tools/registry/foundation.ts` (888) and `engine/observe-views.ts` (4358). They are not invented symbols and are not flower-grade authorities.
- No runtime probe of a hive→grade delta is claimed; the factor arithmetic is source-derived.
