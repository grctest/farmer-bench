# Stage 08 — Harvest timing: right, too early, too late (oats)

**Stage question:** Are field harvest moisture, drydown, shatter/lodging loss, moisture discount and the 32 lb/bu basis consumed and published so the agent can time the Jul 5–25 harvest?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Harvest work order and storage/dry tools registered. |
| Reachable | ✔ | source-verified | Requires mature stand, machine and PHI clearance. |
| Executed | ✔ | source-verified | `estimateFieldHarvestMoisturePct` runs in completion. |
| Effective | ✔ | source-verified | Moisture drives loss, discount and grade. |
| Observable & recoverable | ◐ | source-verified | Drydown forecast exposure not oats-verified. |
| Settled & durable | ✔ | source-verified | Moisture/test weight persisted on lot. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`harvest_crop` → `registry-work-order-harvest.ts` → `crop-completion-harvest.ts` → `estimateHarvestMoisture` (`crop-completion.ts:597`) / `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:30`) → `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) → `shatterLossFactor` / `lodgingLossFactor` (`timing-curves.ts:720/743`) → `harvestGradeForCrop` → lot (moisture, test weight, grade) → `get_field_status`.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Harvest window Jul 5–25 | `oats.json` `harvest.window` | source-verified | Present |
| Typical 14–18%, ideal 12.5–13, safe 12–13 | `grain-handling.json` oats profile | source-verified | Present |
| Severe gate 16% | `grain-handling.json` oats `elevator_severe_moisture_pct = 16` | source-verified | Present |
| 32 lb/bu test weight | `grain-handling.json` oats `test_weight_lb_per_bu` 32 | source-verified | Present |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts:30` `estimateFieldHarvestMoisturePct` | source-verified | Present |
| Drydown | `src/farmbench/engine/harvest.ts:250` `drydownMoisture` | source-verified | Present |
| Moisture discount | `src/farmbench/engine/harvest.ts:300` `moistureDiscountCents` | source-verified | Present |
| Shatter/lodging | `src/farmbench/engine/timing-curves.ts:720/743` | source-verified | Present |

## Source-verified specifics

- The oats grain-handling profile publishes `test_weight_lb_per_bu` 32 and `elevator_severe_moisture_pct` 16; the 32 lb/bu basis reaches grading through `grainTestWeightBand` (`crop-quality.ts:2698`).
- `moistureDiscountCents` defaults to a 15.5% standard moisture; for oats the 13% ideal is used for the harvest grade ceiling (`grainMoistureBandsForCrop` → `gradeCeilingPct = min(15.5, 13) = 13`), so a 14% lot grades high moisture.

## Gaps

- The default `standardMoisturePct = 15.5` in `moistureDiscountCents` is not the oats 13% ideal; if a caller uses the default, oats is under-discounted. This is a **Low/Medium** unit-default observation; the harvest grade path does use 13%.
- No oats-specific proof that a drydown forecast is published before booking; the preview helper `moistureSettlementPreview` (`harvest.ts:1021`) exists.
