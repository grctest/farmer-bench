# Stages 9-11 - Observation, failure modes, profit and repeatability (dry bean sclerotinia)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 9 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `scout_field` | `field-work.ts:955-1024` | Noisy pressure, pest quality, expected loss, resistance, beneficial releases, `epidemiology` with profile, thresholds, treatment block and bounded forecast |
| Head-rot alert | `observe-alerts.ts:1288-1305` | At infection pressure >= 0.3 for dry bean/sunflower: `sclerotiniaDiseasePressure` share, severity, `spray_field` enabling tool |
| Dry-bean spray window | `CROP_SPRAY_WINDOWS.dry_bean` (`pests.ts:1253-1261`), wired `observe-alerts.ts:1321-1328` | Window start, deadline, pressure, action pressure, cost, `spray_field` |
| Sunflower spray window | none (`cropSprayWindowFor('sunflower')` -> undefined) | DS-4 |
| Forward cure/grade | Potato only (`observe-views.ts:2903`); dry bean has no analogue | Gap |

## Stage 10 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Out-of-stage pest | Stage gate `pests.ts:547-553`; pressure zeroed `agronomy.ts:948-958` | Specific |
| Insufficient cash for treatment | Spray inventory gate `registry-work-orders.ts:1990-2012` -> `QUEUED` + `order_input` | Actionable |
| Blocked label/PHI | `LABEL_VIOLATION` blocks (`registry-work-orders.ts:2040-2084`); harvest PHI downgrade (`crop-completion-harvest.ts:646-667`) | Specific |
| Weather-washed spray | `RAINFAST`/wind/inversion cuts (`work-order-label-checks.ts:276-302`) | Specific |
| Untreated outbreak | Whole-field: severity + timing grade (above). Zoned: none | DS-1 |
| Caller-forged efficacy | No such argument | Not possible |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:439-459`) | Specific |
| Refused spray keeping violations | `registry-work-orders.ts:2087-2136` (label checks run before order creation) | LOW side-effect |

## Stage 11 - Profit, invariants and repeatability

- **Cost:** 3,200¢/acre is advisory only (DS-3); the actual pass costs product value plus machinery.
- **Saved versus taken:** whole-field unsprayed at pressure 1 loses 25% via the severity factor and can grade `sample`; a window fungicide recovers 60% of that loss and keeps a neutral timing grade.
- **Resistance carryover:** per-mode map persists across seasons (`agronomy.ts:633-672`), invariant-bounded (`invariants.ts:645-648`).
- **Rotation memory:** the shared Sclerotinia host group prices a tight dry-bean/sunflower return (`refinedRotationQualityFactor`, `lat.md/crops.md:71`), so a second season is harder.
- **Invariants:** `assertStateInvariants` (`invariants.ts:121`) covers chemical and lot bounds; no sclerotinia-specific gap found.
- **Repeatability in 365 days:** dry bean and sunflower both fit one season; a second season needs a second year.
- **Technical support:** partial. **Economic viability: not verifiable** without a fixed-seed run.
