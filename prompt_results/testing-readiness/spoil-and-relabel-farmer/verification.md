# Verification

## Fixed setup

Seed 1 (as instructed), current `realism_v1` ruleset, 365-day horizon, source-only. Runtime **not re-probed**: no dispatcher probe, test suite, full check chain or live model provider; no lat CLI.

## Evidence classes

- **source-verified** - a guard, caller or state shape was read at the cited file:line and the outcome follows by inspection.
- **committed-artifact** - none used.
- **runtime-probed** - none; no runtime probe was authorized.

All findings are source-verified. "Accepted today" means the source condition cannot reject the value; no storage Night was executed.

## What was verified

- Full reads: `flower-quality.ts`, `flower-contract.ts`.
- Targeted reads: `crop-quality.ts#advanceStoredCropQuality` (flower/forage/produce/grain branches), `storage-logistics.ts` (wet holding, mixing, heating, pest caps, capacity), `drying.ts` (mycotoxin index, grade gate, co-storage, wet-clock clearing, Night shrink), `market-sale-paths.ts#settledLotPriceCents`, `scoring.ts#scoreFarmRun` and `collectRawSums`/haircuts, `market-system.ts` Night shrink and wet-holding callers, `agronomy.ts` Night call order, `tick.ts` system order, `grade-discounts.ts` florist rows, `crop-completion-harvest.ts` storability stamp.
- Design docs: `README.md`, `lat.md/crop-operations.md#Hauling and storage`, `crops.md#Crop quality and rotation memory`, `flowers.md#Quality, storage, and postharvest`, `marketing-channels.md#Unit-aware crop sale routing`, `scoring.md#NAV and outcomes`, `invariants.md`, `state-seams.md`, `state-model.md`.

## What was not verified

- No storage Night, sale or flower decay was executed; the `SP-01`/`SP-02` arithmetic is proven from the source formulas.
- The ~10 700 lines of storage/drying/quality/scoring source were audited at the named functions, not every branch.
- Not every non-test `lat.md` file was read end to end.
- Species-specific potato/sugar-beet/forage quality branches were inspected only around their cap/validation checks.

## Search queries used

```
grep -n "export function advanceStoredCropQuality" -A 150 src/farmbench/engine/crop-quality.ts
grep -n "export function advanceWetHoldingClocks|binMixingSpoilageShare|siloHeatingRisk" src/farmbench/engine/storage-logistics.ts
grep -n "export function mycotoxinRiskIndex|effectiveGradeForLot|SAMPLE_GRADE_MYCOTOXIN_THRESHOLD" src/farmbench/engine/drying.ts
grep -rn "advanceStoredCropQuality" src/farmbench --include '*.ts'
grep -rn "nightlySpoilageOwned" src/farmbench --include '*.ts'
grep -n "florist_a|florist_b|florist_c|cull" src/farmbench/engine/grade-discounts.ts
grep -n "inventory" src/farmbench/engine/scoring.ts
```

## Evidence summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 2 | SP-01, SP-02 |
| Low | 3 | SP-03, SP-04, SP-05 |

Verdict: **partially functional** - physical decay is persisted and reaches grade and (for grain) value, but flower book value survives decay and grain shrink is charged by two owners.
