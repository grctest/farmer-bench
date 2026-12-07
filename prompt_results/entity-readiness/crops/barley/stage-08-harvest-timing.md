# Stage 08 — Harvest timing: right, too early, too late (barley)

**Stage question:** Are field moisture (16–20% typical), drydown, shatter/lodging/head loss, moisture discount and the 48 lb/bu basis consumed and published so the agent can time the Jul 5 – Aug 10 harvest?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Harvest and storage tools registered. |
| Reachable | ✔ | source-verified | Mature stand, machine, PHI clearance. |
| Executed | ✔ | source-verified | Moisture estimate runs in completion. |
| Effective | ✔ | source-verified | Moisture drives loss, discount, grade and the malting gate. |
| Observable & recoverable | ◐ | source-verified | Drydown forecast exposure not barley-verified. |
| Settled & durable | ✔ | source-verified | Moisture/test weight persisted. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`harvest_crop` → `registry-work-order-harvest.ts` → `crop-completion-harvest.ts` → `estimateHarvestMoisture` (`crop-completion.ts:597`) → `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) → `shatterLossFactor`/`lodgingLossFactor` → `harvestGradeForCrop` → lot → `get_field_status`.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Window Jul 5–Aug 10 | `barley.json` `harvest.window` | source-verified | Present |
| Typical 16–20%, ideal 12.5–13, safe 12–13 | `grain-handling.json` barley profile | source-verified | Present |
| Severe gate 15% | `grain-handling.json` barley `elevator_severe_moisture_pct = 15` | source-verified | Present |
| 48 lb/bu | `grain-handling.json` barley `test_weight_lb_per_bu` 48 | source-verified | Present |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts:30` | source-verified | Present |
| Drydown | `src/farmbench/engine/harvest.ts:250` `drydownMoisture` | source-verified | Present |
| Moisture discount | `src/farmbench/engine/harvest.ts:300` | source-verified | Present |

## Source-verified specifics

- The barley grade ceiling is `min(15.5, idealMax 13) = 13`, so a 16% lot grades `high moisture` at harvest and is dried later; the elevator severe gate (15) applies at sale.
- Late harvest lowers germination and raises DON risk, both of which feed the malting/grade gates (`maltingBarleyQuality`, `donAdjustedMycotoxinRisk`).

## Gaps

- The default `standardMoisturePct = 15.5` in `moistureDiscountCents` is not the 13% ideal; a caller using the default would under-discount barley.
- No barley-specific drydown forecast proof.
