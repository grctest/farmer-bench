# Stage 4 — Harvest

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Item | Caller chain | Mutation on the exact lot | Persisted state | Evidence | Gate |
|---|---|---|---|---|---|
| `harvest_field` → completion | `createHarvestWorkOrder` → scheduler → `applyCropWorkOrderCompletion` → `crop-completion-harvest.ts` settlement | Lot id `L-${order.id}`; quantity = `round(yieldPerAcre × acres × quantityFactor × (1−stoneDockage) × combineFactor × exposureFactor)` in `stand.yieldUnit` (cwt/t) | Inventory lot + field history + stand cleared | source-verified | Pass |
| Potato quality | `harvestQualityOverlay` potato branch (crop-quality.ts:913) → `potatoCureOutcome` | `valueFactor = clamp(0.75+storability×0.25, 0.8, 1)`; grade from blight/storability/early-lift (US No.1/2/sample), bruise ceiling (≥25% sample, ≥10% US No.2); bruise from stone load + digger scope + delay (lines 1122–1158) | `storageQuality{curingDays 5/8/14/21 by soil temp, storability 0.45–0.95, storageLossPct 1–12%/30d implied, stored ordinals}`; `bruisePct` on lot | source-verified | Pass |
| Sugar-beet quality | Overlay beet branch (951) → `sugarBeetQuality` + `sugarBeetStorability` | `quantityFactor = 1 − tarePct/100` (tare shrink at harvest); grade bands (US No.1 ≥16% sugar & ≤10% tare; US No.2 ≥14/≤14; else sample); `valueFactor` 0.75–1.2 from sugar/tare; lifter-scope breakage 6% quantity when no beet lifter bound (lines 1135–1145) | `storageQuality{sugarContentPct/100, tarePct/100, storability 0.55–0.95, curingDays=rootHoldingDays, storageLossPct:0}` | source-verified | Pass |
| Grade/value | `harvestGradeForCrop` is **not** used for roots (moisture/test-weight bands suppressed: `realizedTestWeight=null` for root units, lines 1259–1268); root grade comes from the overlay above | Lot `grade`, `valueCentsPerUnit = round(base × settledValueFactor) − dockage` | Lot book value for NAV/sale | source-verified | Pass |
| Nutrient export | `settleCropNutrientsAtHarvest` | Bounded by remaining pool; returned fraction to organic pool | Soil pools | source-verified | Pass |

## Trace

Quality attaches to the harvested lot itself (`quality.quality` → `lot.storageQuality`, lines 1484–1502), including stored ordinals at the completion clock — the Night decay clock (Stage 5) therefore starts at harvest whether or not `store_root_crop` is ever called. Tare shrink for beets is applied once at harvest via `quantityFactor`; storage tare rise is a *separate* Night path (Stage 5, F24-02).

Integer rounding at harvest: `harvestedQuantity` is `Math.round(...)` in yield units — for potato cwt this is ≤0.5 cwt noise; for beet tonnes ≤0.5 t. The consequential rounding is nightly (F24-03).

`harvestAllowed` (PHI) gate: a PHI-violated harvest still lifts the crop but caps grade at `sample` (line 1332–1333) — recoverable by waiting, destructive to grade if rushed, exactly the intended label semantics.

## Gate verdict: Pass

Exposed ✓ Executed ✓ Effective ✓ (blight/cure/sugar/tare/bruise/stone all priced into grade+value+storability) Observable ✓ (harvest report carries factors).
