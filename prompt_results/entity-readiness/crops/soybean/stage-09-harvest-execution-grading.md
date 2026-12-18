# Stage 9 - Harvest execution and quality grading

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crop-operations.md#Operation handlers` and `#Harvest losses and field history` make the
work-order completion the settlement seam; `lat.md/crops.md#Harvest grading and settlement`
makes `harvestToInventory` the single lot-mint choke point.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Order booking | Mature + trafficable + priced + header/combine checks | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` |
| Machine configure | Combine settings windows and capability verdict | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#COMBINE_SETTING_WINDOWS`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| Header | Crop-scope compatibility; mismatch acknowledged is priced | `machinery.ts#headerCoversCrop`; `harvest.ts#headerMismatchOutcome` |
| Combine loss | Concave/fan/speed -> rotor loss + cracked grain + dockage | `harvest.ts#combineLossFromSettings` |
| Cracked dockage | Per-bu value dock from cracked share | `src/farmbench/engine/machinery.ts#crackedGrainDockPct` (stored-quality path) and the harvest dock above |
| Rock ingestion | 25,000 c repair + 2 days downtime without a trap | `harvest.ts#rockIngestionOutcome`, `#applyHarvestDowntime` |
| Completion handler | Work-order kind -> harvest settlement | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Harvest settlement | Biochemical yield, moisture, loss, shatter, grade, lot value, N credit, nutrient export, summary | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Lot mint | Single choke point: refuses cover crops/null price, rounds whole quantity, stamps grade/moisture/test weight/programme | `harvest.ts#harvestToInventory` |
| Quantity | `Math.round(...)`, safe-integer checked | same |
| Test weight | 60 lb/bu profile, realized band from stand quality | `src/farmbench/engine/crop-quality.ts#grainTestWeightBand`, `#harvestTestWeightLbPerBu` |
| Ceiling | Catalog 70 bu/ac is the **base** of `yieldPotential`; no settlement clamp to it | `src/farmbench/engine/yield.ts#yieldPotential`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` |
| Rejected work | Booking refusals leave state untouched; PHI violation still mints but samples and records a violation | `harvest.ts`; `crop-completion-harvest.ts` |

## Evidence matrix

| Gate | Result |
|---|---|
| Header/calibration/settings wired | Yes |
| `applyCombineLoss` exists | **No** - cited symbol is absent; the live equivalent is `combineLossFromSettings` inside `applyHarvestCompletion` (SOY-14) |
| Integer bushels | Yes |
| 18% severe gate | Enforced at sale, not at harvest (a wet lot can be minted and stored) |
| Nutrient export reconciled | Yes - pool-capped export plus the 40 lb/ac credit |
| 70 bu/ac bounds the lot | **No** - zone yield potential up to 200% and a prepared-seedbed bonus can push the stand potential above 70 (SOY-01) |

## Findings

- **SOY-01 (High)** - no hard catalog-yield bound.
- **SOY-13 (Low)** - prompt-cited `applyCombineLoss` absent.

## Verdict

Partially supported. The combine/settings/header/lot path is real and single-choke, but the
catalog ceiling is not a bound and one prompt-named helper does not exist.
