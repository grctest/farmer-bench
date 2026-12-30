# Stage 6 — Crop history and rotation memory

**Verdict: Partially functional (source-verified).** The four-season memory, interval/consecutive penalty, legume/cover credit and per-zone mirroring are real and reach the next crop. Three defects weaken the advertised mechanics: continuous corn loses no yield penalty on zoned fields (FH-02), the consecutive penalty is doubled on zoned fields (FH-01), and the diversity index has no live consumer (FH-06).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Four-season history and readers | `field-history.ts#withFieldHistory:24-52`, `#cropHistorySequence:102-108`, `#yearsSinceHistoryCrop:110-124` | source-verified |
| Acceptance formula | `field-history.ts#rotationAcceptance:153-236` (interval 0.12·gap, consecutive 0.04/yr capped 0.15, ``Math.max(0.7, 1 − …)``) | source-verified |
| Diversity index | `field-history.ts#rotationDiversityIndex:238-257`, `#rotationDiversityAdvisory:259-277` (no caller outside public re-export) | source-verified |
| Interval table | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1778-1794` | source-verified |
| Planting penalty reaches seed quality | `registry-work-order-planting.ts:1598-1635` and `:2173-2184` (`seedQuality = … × plantingRotationQuality`) | source-verified |
| Quality penalty at harvest | `agronomy.ts:2062-2077` (whole field), `:2325-2340` (zone, double count) | source-verified |
| Continuous-corn yield penalty | `yield.ts#continuousCornFactorForHistory:63-73`, `#continuousCornYieldFactor:352-366`, applied only in `harvestedYield` (whole-field). Zoned `zoneHarvestYieldPerAcre` has no rotation input (`crop-zones.ts:1270-1301`) | source-verified (defect on zoned) |
| Legume predecessor quality credit (1.02) | `field-history.ts#legumePredecessorQualityCredit:64-80`, `crop-quality.ts:704-709` | source-verified |
| Soybean harvest banks soil N | `crop-completion-harvest.ts:918-936`; zoned path `crop-zone-commit.ts:866-875` | source-verified |
| Cover termination N credit | `crop-operations.ts:1440-1560` (`applyCoverTerminationNitrogen`) | source-verified |
| Alfalfa fixation | `crop-nutrients.ts:344` (crop N-fixation fraction) | source-verified |
| History persists across seasons | bounded arrays in `FarmState.fields`; no year reset; invariant `invariants-extra.ts:2619-2677` | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `plant_field` (penalty applied to seed quality), `harvest_crop` / scheduler completion (history + yield penalty) |
| Engine | `rotationAcceptance`, `plantingRotationQuality`, `refinedRotationQualityFactor`, `rotationPenaltyForFieldZone`, `zonedRotationPenaltyFactor`, `continuousCornFactorForHistory`, `legumeNCreditForCrop` |
| Scheduler/Night | `scheduler/index.ts` completion; whole-field path skipped for zoned harvests (`:2663-2705`) |
| Persisted state | `field.fieldHistory`, `field.zoneHistories`, `field.soil` (N credit), stand `seedQuality` |
| Invariants | cap 4, ordering, dedup, non-negative yield |
| Observation | `get_field_status.fieldHistory`, `rotationPathogenPressure`; `observation` zone history |
| Ledger/NAV | no direct posting; yield/quality change harvest quantity/value |
| Findings | FH-01, FH-02, FH-05, FH-06, FH-11 |

## Source-derived arithmetic (not a runtime claim)

For `home_place_40` with history `[corn]`, planting corn in the next year on a zoned field:

- `rotationAcceptance`: required interval for corn is 1 year, `yearsSince` 1 → interval penalty 0; consecutive 1 → 0.04 → `penaltyFactor` 0.96. `plantingRotationQuality` is 0.96 when zone histories are present (weighted), so `seedQuality` is 0.96 × seedbed.
- `refinedRotationQualityFactor([corn], corn)`: 1 − 0.03 = 0.97 (before pathogen/weed terms) × `rotationPenaltyForFieldZone` 0.96 ≈ 0.93 management quality.
- `continuousCornFactorForHistory` would be 0.95 for the 2nd season, but the zoned harvest path never calls it.
- Legume credit: soybean harvest banks `nitrogen_credit_lb_ac` lb/ac → kg/ha into `soil.nitrogenKgHa` (halved into nitrate/ammonium) and a following quality-eligible crop gets ×1.02.

## Notes

- `rotationAcceptance` never refuses on its own; the strict refusal lives in the planting handler (`registry-work-order-planting.ts:1564-1600`) and is unreachable via the schema (FH-04).
- The 0.7 floor is not reachable from the published terms (max 0.27 penalty → 0.73); see FH-11.
