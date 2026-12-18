# Stage 9 — Harvest execution and quality grading

Verdict: **fully functional** (all gates pass). Evidence: source-verified.
Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `harvest_field`, `start_work_order`/`activate_work_order`, `store_root_crop`, `get_field_status`, `manage_harvest`; `headerId`, `machineId`, `operatorId`, `zoneId`, `trafficOverride`. |
| Registration / availability | field-work orders 18–19; work-order variants in `registry-work-order-harvest.ts`; root storage `registry/storage.ts#store_root_crop`. |
| Handler → engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion` → `harvest.ts#harvestToInventory` (single lot-mint choke point); `crop-quality.ts#harvestQualityOverlay`, `#potatoCureOutcome`, `#potatoExcessNitrogenGradeFactor`, `#potatoBlightPressure`. |
| Scheduler / Night caller | `scheduler/index.ts#runScheduler` validates machine capability and completeness before completion; `agronomy.ts` night pass ages the held lot. |
| Persisted state / invariants | lot `unit: 'cwt'` (`stand.yieldUnit` from `crop.yield_ceiling.unit.split('/')[0]`), integer `quantity`, `grade ∈ {US No. 1, US No. 2, sample}`, `valueCentsPerUnit`, `bruisePct`, `storageQuality{storability,curingDays,storedYearIndex,storedDay}`, `harvestReport`; `state/invariants-sensing-marketing-water.ts` bounds storability/curingDays/storageLossPct. |
| Observation / alert | `get_field_status` harvest readiness; harvest-summary `status` action returns `HarvestSummaryRecord` rows; `sample_lot` read tool for the lot. |
| Ledger / NAV | harvest cost terms + repair postings form cost; lot book value enters `scoring.ts` inventory; cash only at sale. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `potato_harvester_2row` required; generic harvester refused | `machine-capability.ts#machineCapabilityVerdict` root-crop branch (requires owned bound scoped lifter/explicit header); `harvestImplementCoversCrop`; `equipment.json` `potato_harvester_2row` `crop_scope: ['potato']` | source-verified + committed-artifact | live |
| Bruise and stone damage graded | `harvestQualityOverlay` (`overlayBruisePct` from `stoneStatePct`/`field.stoneLoad`, non-`potato` digger +8), `harvestToInventory` handling bruise, `bruiseGrade` ceiling in `crop-completion-harvest.ts` | source-verified | live |
| Expected yield 550 cwt/ac persisted as integer cwt | `catalog/data/crops/potato.json#yield_ceiling`; `crop-completion.ts` derives `yieldUnit = 'cwt'`; `harvestToInventory` rounds `quantity` with `Number.isSafeInteger` guard | source-verified | live |
| Grade persisted on the lot | `harvestToInventory` `grade` field; `worstGrade([cracked, malting, combined bruise/disease, sprout, quality.grade, harvestGradeForCrop(...)])` | source-verified | live |
| Blight pressure at harvest drives grade | `field.cropQuality.blightPressure` persisted nightly (agronomy) → `harvestQualityOverlay` → `potatoCureOutcome` (blight ≥0.55 ⇒ sample) and `potatoBlightTimingAdjustment` | source-verified | live |
| Cure outcome / storability 0.45–0.95 / 1–12 % per 30 days | `crop-quality.ts#potatoCureOutcome` (`storability` clamp 0.45–0.95, `storageLossPctPer30Days = clamp((1-storability)*30,1,12)`, `curingDays` from soil temp) | source-verified | live |
| Rejected work rolls back rather than minting a lot | `harvestToInventory` throws `UNSELLABLE_CROP` for cover/no-price crops; capability/invariant failures reject the work order before completion; no mint path found in a rejection branch | source-verified | source-level only; no runtime rollback probe |
| Nutrient export reconciles with soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest` caps export by available soil pools | source-verified | live |

No open findings in grading itself. The **use** of the earned grade at sale is
covered in stages 10/12 (POT-H1, POT-C1), not here.
