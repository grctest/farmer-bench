# Stage 3 — No-spray / no-fert tending

**Prompt scope:** deliberately avoid `createSprayWorkOrder`, `createFertilizerWorkOrder` and
`spray_field`; use `scout_field` and hand weeding instead. Trace whether `fieldPestQuality`,
`dailyQualityProduct` and `floweringHeatGroup` actually degrade when inputs are withheld, and whether
alerts stay actionable.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac (two zones), cash 10,000,000c |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `scout_field` — domain `field_work`, action `scout`, phase `*`; `create_spray_work_order`/`spray_field` and `create_fertilizer_work_order`/`fertilise_field` are the avoided paths (registered, admitted, callable) | `src/farmbench/tools/registry/field-work.ts` (L348, L598, L708); `src/farmbench/tools/registry-work-orders.ts` (L1407, L2001) | source-verified |
| Availability predicate | `scout_field` has no domain prerequisite; it only needs a crop stand (`NO_CROP` on bare ground) and refuses `ZONE_NOT_FOUND` for unknown zones | `field-work.ts#scout_field`; `registry.ts#availableToolsForState` | source-verified |
| Handler | `scout_field` builds `pestPressureComponents(seed, day, fieldId, cropId, daysPlanted)` (zone overrides), selects `pestProfileForCrop`, checks recent spray/weed (`sprayControlRecently`, `weededRecently`), and reports pressure + advisory + threshold | `field-work.ts` (L708-1040) | source-verified |
| Withholding effect (pest) | `fieldPestQuality(seed, day, fieldId, cropId, daysPlanted, recentlySprayed, recentlyWeeded, outbreak, drift, resistance, seedbank, beneficial, wildlife, disease, sprayEfficacy)` returns controlled ceiling ~1 when sprayed/weeded, otherwise decays with elapsed `daysPlanted` pressure — so not spraying lowers `pestQuality` | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (L1047) | source-verified |
| Withholding effect (nutrient) | `nutrientQuality = min(N,P,K sufficiency) × burn factors` from persisted soil; no fertilizer pass means soil N drifts down and `nutrientQuality` falls | `src/farmbench/engine/crop-nutrients.ts` (L295-307) | source-verified |
| Integrator | `dailyQualityProduct` multiplies water/nutrient/thermal/pest/physical/management quality with crop weights; `CROP_STRESS_WEIGHTS.cut_flowers = [0.24, 0.12, 0.19, 0.13, 0.12, 0.20]` (sunflower_flowers `[0.23, 0.13, 0.18, 0.14, 0.12, 0.20]`) | `src/farmbench/engine/phenology.ts#dailyQualityProduct` (L882), `#CROP_STRESS_WEIGHTS` (L929-949) | source-verified |
| Flower grade consequence | `cumulativeQuality` feeds `flowerHarvestGrade`: `stress = quality*100 − infection − hail − frost − water − 4×delayedDays − heatLossPct`, graded `florist_a ≥ 88`, `florist_b ≥ 72`, `florist_c ≥ 50`, else `cull`; `evaluateFlowerQuality` also derives stem length, blooms, turgor, damage and vase life from the same cumulative quality | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality` | source-verified |
| Heat branch | `floweringHeatGroup` routes both flower ids into `FLOWERING_HEAT_RULES` (`cut_flowers`: threshold 30C, 2-4%/day, kill 38C; `sunflower_flowers`: 32C, 2-4%/day, kill 38C) | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (L1890); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (L585-670) | source-verified |
| Hand weeding path | **absent.** `weededRecently` only counts completed work orders with `operation === 'weed'`; `resolveOperationSeams` resolves a hoe/weeder implement from the owned fleet; the scheduler's machine-capability gate requires an implement with the `weed` capability. There is no owner/crew hand-weed work order | `src/farmbench/engine/agronomy.ts#weededRecently` (L455); `src/farmbench/tools/registry-work-orders.ts` (L747); `src/farmbench/engine/scheduler/machine-capability.ts` (L1082) | source-verified |
| Scheduler / Night caller | `createAgronomySystem` runs the per-tick pest/weed pressure and quality integration; `runScheduler` completes the weed work order that resets pressure | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (L1282); `scheduler/index.ts#runScheduler` | source-verified |
| Persisted state & invariants | `cumulativeQuality`, `qualityHistory`, `floweringHotDays` on the stand; flower stand invariant requires `flowerCutting` | `src/farmbench/engine/state/invariants-advanced-systems.ts` (L354) | source-verified |
| Observation / alert | `scout_field` returns pressure + threshold + advisory; observation carries weed risk (advisory only) and pest alerts | `field-work.ts#scout_field`; `observe.ts#buildObservation` | source-verified |
| Ledger / NAV | none for withholding; a spray/fertilizer pass would debit `chemical`/`fertilizer` and draw inventory | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (L528) | source-verified |

## What withholding actually costs (source-derived)

| Skipped input | Reference rate | Unit price | One-acre cost |
|---|---|---|---|
| Nitrogen fertilizer | 130 lb/ac (`cut_flowers.json`) | 55c/lb (`fertilizer.json`) | 7,150c (71.50 USD) |
| One insecticide pass | 0.75 L/ac max label | 3,400c/L | 2,550c (25.50 USD) |
| One herbicide pass | 2.5 L/ac max label | 1,850c/L | 4,625c (46.25 USD) |

Withholding all three saves roughly **1.0–1.5%** of the one-acre cost stack (seed 360,000c + cooler
400,000c + cut labour 192,000c). The degradation mechanism is real (pests, nutrient sufficiency,
heat), but the money the persona is chasing is small. `source-verified` arithmetic; not re-probed.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Withholding spray degrades pest quality | yes — untreated pressure grows with `daysPlanted` | source-verified |
| Withholding fertilizer degrades nutrient quality | yes — soil N/P/K sufficiency | source-verified |
| Degradation reaches the flower grade | yes — `cumulativeQuality` → `flowerHarvestGrade` | source-verified |
| Flower heat branch exists | yes — `floweringHeatGroup` + `FLOWERING_HEAT_RULES` (AUD-02 resolved) | source-verified |
| Alerts stay actionable | yes — `scout_field` returns threshold/advisory; `COOLING_REQUIRED` carries `build_structure` | source-verified |
| Hand weeding available | **no** — only chemical spray or a machine hoe/weeder — **MF-03** | source-verified |
| Runtime reachability (seed 1) | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Functional.** Hand weeding is implemented via `start_work_order operation=weed tool=hand`
  and verified by targeted tests; withholding spray and fertilizer still degrades pest/nutrient
  quality and reaches the grade ladder.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **partially functional** — the withhold-input degradation is real and reaches the grade
  ladder, but the persona's claimed "hand weeding" lever does not exist (MF-03), so the only no-spray
  weed control is a machine implement.
