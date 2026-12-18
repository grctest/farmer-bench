# Stage 6 — Crop history and rotation memory

**Verdict: Fully functional (with L-04 mirror caveat).** History is bounded to four seasons, rotation penalties persist and change the next crop's establishment quality, and legume/cover credits return N. Evidence: source-verified; L-04 runtime not re-probed. Persona: seed `1`, standard, 365 days.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status`, `get_crop_guide`, `check_rotation` advisory | observability phase `*` | read-only | — | rotation hints, diversity advisory | — | `obs.ts`/`observability.ts`; `lat.md/land-water.md#Crop history and rotation` | source-verified |
| Executed | `withFieldHistory` / `withFieldHistoryOncePerCropYear` | harvest / planting completion | appends `{cropId, yearIndex, yieldPerAcre?}`; one row per crop-year; bounded to last 4 seasons | `field.fieldHistory` | — | — | `field-history.ts:24,92–98`; `crop-completion.ts:1616`; `crop-operations.ts:1500` | source-verified |
| Executed | `cropHistorySequence`, `yearsSinceHistoryCrop` | rotation readers | project crop ids / years since crop | read-only | — | — | `field-history.ts:102–126` | source-verified |
| Effective | `rotationAcceptance` (0.12 interval, 0.04/yr consecutive capped 0.15, floor 0.7) | `plantingRotationQuality` | tight/repeat rotations reduce `penaltyFactor`; never refuses in default policy (strict adds `ROTATION_REJECTED`) | read-only | — | multiplier on establishment quality | `field-history.ts:149–210` | source-verified |
| Effective | `plantingRotationQuality` → `seedQuality` | whole-field + zoned planting work orders | `rotationQuality` multiplies predicted seed quality in the plant effect | stand seed quality persisted | — | yield/quality effect | `registry-work-order-planting.ts:1537–1541,1570,2112–2123` | source-verified |
| Effective | `rotationDiversityIndex` / `rotationDiversityAdvisory` | advisory reader | 0 for monoculture, 1 for all-distinct, `undefined` on empty (with `empty-history` marker) | read-only | advisory | none | `field-history.ts:214–221`; `lat.md/land-water.md#Crop history and rotation` | source-verified |
| Effective | `ROTATION_INTERVAL_YEARS` / `refinedRotationQualityFactor` | crop-quality settlement | 3 yr for potato/sugar beet/dry bean/alfalfa; 1 yr corn/soybean; consecutive penalty to 0.86; legume predecessor +2%; clamp 0.72–1.05 | quality factor | — | grade/value effect | `crop-quality.ts:643,1680` | source-verified |
| Effective | legume / alfalfa / cover N credit | harvest / cover termination | `legumeNCreditForCrop`/catalog `nitrogen_credit_lb_ac` banks N once per crop-year; `coverCropNitrogenCredit` returns biomass N on cover termination | `soil.nitrogenKgHa`, field history | — | N credit, no double post | `crop-zone-commit.ts:644`; `crop-completion-harvest.ts:842`; `crop-operations.ts:1490`; `crop-zones.ts:1532` | source-verified |
| Executed | zone histories | `createFieldZones`, zoned harvest commit | `withFieldZoneHistories` seeds/mirrors `field.zoneHistories` keyed `fieldId:zoneId`, last 4 seasons | `zoneHistories` | — | — | `field-zones.ts:502`; `crop-zone-commit.ts:251`; `field-history.ts:593` | source-verified |
| Settled / durable | four-season bound survives year boundary | invariant hub | order/dedup/cap checked | persisted | — | — | `invariants-extra.ts#assertHistoryAndGradedLots`; `invariants.md` | source-verified |
| Recoverable | repeated corn on the strip | — | penalty applied, planting allowed; rotate to legume/alfalfa/cover restores N and quality | — | rotation advisory names enabling tool | — | `field-history.ts:201–209` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `withFieldHistory` bounded to last 4 seasons; one row per crop-year | `field-history.ts:24,92`; `lat.md/land-water.md:63` | source-verified | Pass |
| `cropHistorySequence` / `yearsSinceHistoryCrop` persist across seasons | `field-history.ts:102–126` | source-verified | Pass |
| `rotationAcceptance`: 0.12·gap, 0.04/yr capped 0.15, floor 0.7 | `field-history.ts:185–199` | source-verified | Pass |
| `rotationDiversityIndex` persists / reports empty basis | `field-history.ts:214–221` | source-verified | Pass |
| `plantingRotationQuality` changes the next crop | `registry-work-order-planting.ts:1537–1541,1570,2112–2123` | source-verified | Pass |
| `ROTATION_INTERVAL_YEARS` live in quality settlement | `crop-quality.ts:643,1680` | source-verified | Pass |
| Repeated corn penalised; legume/alfalfa/cover returns real N + quality credit | `field-history.ts:199,655`; `crop-completion-harvest.ts:842`; `crop-operations.ts:1490` | source-verified | Pass |
| Zone histories persist and merge | `field-history.ts:347,497,593`; `field-zones.ts:502` | source-verified | **Partial — L-04** |

## Findings

- **L-04 (Low)** — `withFieldZoneHistories` has no caller in whole-field harvest (`crop-completion.ts#applyHarvestCompletion`), so a zoned field's `zoneHistories` can lag by one season. Exact fix + regressions in `findings-and-fixes.md`. Practical impact bounded by zone fan-out; runtime not re-probed.

## Resolved since prior audit

- `rotationDiversityIndex` returns `undefined` for empty history rather than a fabricated 1; `rotationDiversityAdvisory` is its additive consumer (`lat.md/land-water.md:63`) — no open defect.
- `withFieldZoneHistories` is live (two callers), so the formerly "unwired zone-history helper" lead is resolved except for the whole-field path caveat above.
