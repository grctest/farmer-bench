# Stage 5 — Penalties

Trace tight-rotation pathogen/weed factors, root-crop intervals, continuous-corn
ceilings and acre-weighted zone penalties into daily quality, biological yield,
harvest grade and lot value. Check field/zone parity and double application.

Baseline (declared, not executed): seed 1 · `realism_v1` · `standard` opening ·
365-day horizon. Evidence class: **source-verified**; no runtime probe.

## Trace

| Mechanic | Symbol | Live consumer | Channel | Evidence |
|---|---|---|---|---|
| Rotation intervals | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (potato 3, sugar_beet 3, canola 2, dry_bean 3, sunflower 2, alfalfa 3, corn/corn_early 1, soybean 1, winter_wheat 1, barley 1, oats 1, sorghum 1, pumpkin 2, cover_mix 0) | `rotationAcceptance`, `refinedRotationQualityFactor` → pathogen/weed pressure, `diseaseIntervalInoculum` | Feeds the acceptance factor and the daily-quality factor | `source-verified` |
| Pathogen host groups | `ROTATION_PATHOGEN_HOST_GROUPS` (solanaceae; corn row; sorghum/small grain; sclerotinia incl. cut flowers; orchard_replant) | `rotationPathogenPressure` → `refinedRotationQualityFactor` → daily `managementQuality`; also `fieldDiseasePressureFromState` | Daily quality | `source-verified` |
| Pathogen pressure | `rotationPathogenPressure` | `refinedRotationQualityFactor`, `solanaceousSuccessorPressure`, `observability.ts:730` (get_field_status readout) | `factor *= 1 − 0.08 × pressure` | `source-verified` |
| Weed pressure | `rotationWeedPressure` (sort by year; streak ×0.1; corn row +0.08; legume −0.05) | `refinedRotationQualityFactor` | `factor *= 1 − 0.04 × pressure` | `source-verified` |
| Consecutive/root penalties | `refinedRotationQualityFactor` (consecutive 0.03/season down to 0.86; same crop ≥3 ×0.98; potato/sugar-beet repeat ×0.96; legume successor ×1.02; clamp 0.72–1.05) | `agronomy.ts:2071` (whole field) and `:2321` (zone) into `managementQuality` | Daily quality → `seasonQualityIndex` → `cumulativeQuality` → `grainTestWeightBand` → `harvestGrade` → lot grade → `settledLotPriceCents` (grade discount) | `source-verified` |
| Acceptance penalty | `rotationAcceptance(...).penaltyFactor` (interval ≤0.12 + consecutive ≤0.15, floor 0.7) | `plantingRotationQuality` → `seedQuality` at `registry-work-order-planting.ts:1598,2173`; `zonedRotationPenaltyFactor` in daily quality | `yieldPotential = catalogMax × soil × plantingFitness × seedQuality × population` → `biologicalYield` → `harvestedYield` | `source-verified` |
| Continuous-corn ceiling | `continuousCornFactorForHistory` / `continuousCornYieldFactor` (5%/10%/15%) | `harvestedYield(..., {fieldHistory, cropId})` at `crop-completion-harvest.ts:901` and the harvest preview `observe-views.ts:4406` | Harvest yield ceiling only on the **whole-field** path | `source-verified` |
| Zone acre-weighted penalty | `field-history.ts#zonedRotationPenaltyFactor` | `agronomy.ts:2075` (whole-field quality), `plantingRotationQuality` | Daily quality (and seed quality) | `source-verified` |
| Zone harvest yield | `crop-zones.ts#zoneHarvestYieldPerAcre` | `crop-zone-commit.ts:852` | Biological yield × efficiency × combine/field loss − spoilage — **no continuous-corn factor** (R-04) | `source-verified` |

## Double-application and parity findings

1. **Field vs zone — continuous corn (R-04):** `zoneHarvestYieldPerAcre` does not
   accept a rotation context, so zoned continuous corn pays the whole-field
   quality pressure (`refinedRotationQualityFactor(zone.priorCropHistory)`) but
   never the 5/10/15% harvest ceiling that the identical whole-field stand pays.
2. **Acceptance penalty twice (R-05):** the same `rotationAcceptance` penalty
   enters `seedQuality` (yield potential) at planting and, separately,
   `managementQuality` (quality) every daily tick through
   `zonedRotationPenaltyFactor`/`rotationPenaltyForFieldZone`. Source arithmetic
   for 2-year continuous corn in year 2: yield potential ×0.80, daily
   `managementQuality ≈ 0.855` (before other categories). The `+2%` legume
   credit in `plantingRotationQuality` is clipped away by `Math.min(1, …)` for a
   clean seedbed.
3. **Zone repeats count cuts (R-06):** `appendZoneHistory` has no
   once-per-crop-year guard, so a repeat-cut zone (flowers) accumulates several
   `(cropId, yearIndex)` records per year in `priorCropHistory`, inflating
   `refinedRotationQualityFactor` while the merged `field.zoneHistories` is
   deduped.
4. **No penalty outside these channels:** `soilMemoryYieldFactor` is a
   seedbank/carryover/phosphorus/erosion factor (`yield.ts:384`); there is no
   additional diversity penalty.

## Gate assessment

- **Exposed / Reachable / Executed:** the penalty paths are live in the daily
  agronomy system and harvest settlement; no caller-supplied labels are read.
- **Effective:** rotation pressure reaches daily quality, the test-weight band,
  harvest grade and the settled lot discount; the acceptance penalty reaches
  yield potential; the continuous-corn ceiling reaches whole-field yield.
- **Observable:** `get_field_status` publishes `rotationPathogenPressure` and
  `cropQuality`; the strict-only acceptance verdict is not reachable (R-01).
- **Field/zone parity:** incomplete (R-04, R-06).

**Stage verdict:** partially functional (source-verified). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.
