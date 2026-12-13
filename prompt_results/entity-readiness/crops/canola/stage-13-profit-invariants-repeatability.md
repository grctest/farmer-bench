# Stage 13 - Profit, invariants and repeatability

**Verdict: Partially functional.** Rotation memory, the two-year interval and pathogen pressure are durable, and the sale loop repeats safely. Economic viability is **not established**, and one Low finding records disagreeing seed-cost authorities (CAN-05).

## Claim under test

Reconcile a fixed-seed 365-day canola year through 5.5 lb/ac seed, 80 lb/ac N with no legume credit, P/K, lime, protection, 7 L/ha planting, hive cost, fuel, drying, freight, insurance and custom work, then through the graded 1,050 c/bu sale at the 60 bu/ac ceiling, receivables, inventory and NAV. Test the hive boost economics, repeat a second season, and prove guard paths fail safely. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed 365-day reconciliation | **Not performed** | Source-only audit; no runtime probe, no provider, no test suite | - |
| Opening economics | Committed artifact | `docs/reference/scripted-year-baseline.json` - scripted driver unprofitable on seeds 1-3 (-23,045,970 / -27,508,202 / -16,597,981 c) | committed-artifact |
| Hive boost cost vs benefit | Source arithmetic | `pollinationFactor` max 1.075 (+7.5%); at 60 bu x 1,050 = $630/ac the gain is <= $47/ac; 20 hives for 40 ac = $5,000 ($125/ac) at catalog hive value | source-verified arithmetic |
| Two-year rotation durable | Live | `ROTATION_INTERVAL_YEARS.canola = 2`; four-season field history; `rotationAcceptance` penalty; consecutive-crop penalty | source-verified |
| Pathogen pressure durable | Partial | Same-crop pressure via the interval; canola is not in a host group, so cross-host Sclerotinia is not modelled (CAN-07) | source-verified |
| Legume credit absent after soybean/alfalfa | Live | `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` includes canola; `legumeNCreditForCrop('canola')` = 0; harvest credit is soybean-only | source-verified |
| Second-season inventory safety | Live | Inventory ids: `L-<order>` whole field and `L-<field>-<zone>-<crop>-Y<year>` zoned, so a repeat crop does not collide; `assertStateInvariants` enforces uniqueness | source-verified |
| Guard: early/frozen planting | Safe | 5 C soil gate + priced slope; cold seedbeds reduce germination, planting rejected only at zero predicted seed quality | source-verified |
| Guard: untrafficable field | Safe | Work windows/GDD gate; queues or priced mud wear | source-verified |
| Guard: broken combine | Safe | `outOfService`/`readyTick`, repair quote, paused orders resumed by machine id | source-verified |
| Guard: damp self-heating bin | Safe and recoverable | Oilseed heating gate + loss + notice; `dry_batch` is available for bu canola lots | source-verified |
| Seed-cost authorities agree | **No** | `seed-canola` 850 c/lb x 5.5 = 4,675 c/ac; engine varieties 6,400/7,600 c/ac; 10%-of-gross floor ~6,300 c/ac (CAN-05) | source-verified |

## Finding

**CAN-05 (Low) - three provisional seed-cost authorities disagree by ~1.4-1.6x.** The SKU is 4,675 c/ac, the engine variety rows are 6,400/7,600 c/ac, and the economics floor is ~6,300 c/ac. All are `estimate/low`. The purchase path charges the SKU; the others are advisory. At the ceiling the SKU is 7.4% of gross while the variety cost is 10-12%.

## Notes

- Economic result: gross at the ceiling is $630/ac; seed $46.75/ac (SKU), N/P/K, fuel, protection, insurance and drying are additional. The crop is plausibly profitable but unproven; no claim is made. The scripted reference year is unprofitable (committed artifact) and is not evidence about canola.
- The repeatable loop is technically sound on the whole-field path; the zoned pollination omission (CAN-01) means a hive-investing strategy is not repeatably rewarded on the default path.
