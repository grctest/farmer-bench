# Verification - oats

Runtime behavior is **not re-probed**. No dispatcher probe, test, lint,
typecheck, `lat check`, full check chain or live provider was run. All checks
are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog identity | `catalog/data/crops/oats.json` | GDD 4.4/29/1100; plant Mar 20-Apr 25, opt Apr 1-15; harvest Jul 5-25; 90 bu/ac; 400 c/bu; seed 2.5 bu/ac; 0.85 stand; N ref 60; stubble/storage/straw flags |
| 32 lb/bu basis | `core/units.ts#BUSHEL_WEIGHT_POUNDS.oats`; `grain-handling.json`; `crop-quality.ts#grainTestWeightBand` | 32 in units, catalog profile and grade band; no 56 default on the oats path |
| Seed conversion | `catalog/seed-populations.ts#SEED_BUSHEL_CROP.oats`, `#seedCountMetadataFor` (15,500 seeds/lb) | 2.5 bu x 32 lb x 15,500 = 1,240,000 seeds/ac, matching the replant target |
| Seed unit gate | `registry-work-order-planting.ts` :918-940 | Safe-integer `seedUnits` required; fractional odd-acre bu rejected (O-02 still open) |
| Planting tiers | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain` | Optimum Jan 91-115, -1%/day after 122; 4 C soil gate |
| Final planting | `NON_RMA_FINAL_PLANTING_DAYS.oats = 120` | Apr 30; past it fitness x0.7 |
| Replant trigger | `REPLANT_TRIGGERS.oats` | 1,054,000 vs 1,240,000 target before day 130 |
| Frost hardiness | `crop-kill-gates.ts#hardinessThresholdC` | oats -5 C |
| Flowering heat | `FLOWERING_HEAT_RULES.small_grain` | >32 C at anthesis, 4%/day |
| Harvest window gate | `registry-work-order-harvest.ts` :324-360 | Not enforced for oats (OO-M1) |
| Unharvested markers | `field-history.ts` :710-714 | No oats entry; planting-row writer uncalled (OO-H1) |
| DON channel | `crop-completion-harvest.ts` :936-1025; `crop-quality.ts#cropQualityRefusal` :2260-2360 | No oats DON stamp or refusal row (OO-M2) |
| Test-weight grade | `grainTestWeightBand('oats', q)` | Derived 30 + q*6 against a 32 min; low quality -> light test weight |
| Elevator shrink | `grain-handling.json`; `elevatorScaleShrink` | Null band -> zero shrink, drying fee charged (OO-L1) |
| Storage sensitivity | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` | oats present; Night multiplier 1.25 |
| Nurse companion | `intercropping.ts#INTERCROP_PROFILES.oats_nurse` | Separate companion record; no grain lot |

## Replay and year-boundary assertions (source-derived)

- Harvest completion requires the matching mature stand; the stand is cleared in the same transition, so a replay throws instead of posting twice.
- Grain and straw lot ids derive from the work-order id; straw income is stamp-guarded; combine loss is marker-guarded.
- The four-season history ring and soil/lot state survive `advancePhase` rollover with no reset code found.
- An unharvested oats stand mints no lot and no credit, but also earns no carryover penalty (OO-H1).

## Authorized probe evidence

None. No operator authorization was given for a fixed-seed dispatcher probe.

## Explicit non-re-probed statements

- Dispatcher success for plant/harvest/store/sell is not re-probed.
- Two-season termination, NAV continuity and snapshot reload are source-derived, not executed.
- `realism_v1` cool-site and wet-harvest seams were read, not run.
