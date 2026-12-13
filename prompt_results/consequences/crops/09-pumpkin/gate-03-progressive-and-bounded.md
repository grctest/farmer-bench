# Gate 3 - Progressive and bounded

Verdict: **Functional.** Frost injury, holding decay, chilling and rot all accumulate with time and temperature and are clamped, then priced through integer pounds/cents.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts`; `advanceStoredCropQuality` |
| Engine mutation | lot quantity/value/grade; `storageQuality.storageLossPct`, `chillingPct` |
| Scheduler/Night caller | Night `advanceStoredCropQuality` |
| Persisted state | lot and storage record |
| Observation/alert | holding/rot notices, wet-limit |
| Recovery action | re-cool, sort, dispose |
| Buyer/disposal gate | grade table (`immature` 0.2, `chilled` 0.25, `rotted` 0.4); `settledLotPriceCents` |
| Ledger/NAV settlement | value write-down; NAV |
| Source symbols | `crop-quality.ts#pumpkinFrostInjuryPct` (4/night, cap 40), `#pumpkinFrostGradeCeiling` (B >=10, C >=25), `#produceHoldingLoss` (base 0.22 over window, chill/heat/dry/wet shares, cap 0.85, chilling cap 30), `#advanceStoredCropQuality` |
| Evidence class | source-verified |

## Curves

| Loss | Formula | Bound |
|---|---|---|
| Frost injury | `4 x sub-minus-1 nights` | 40% |
| Frost grade ceiling | none <10, B >=10, C >=25 | - |
| Holding base | `min(1, hours/windowHours) x 0.22` | 22% |
| Chilling share | `min(0.3, (10 - T) x 0.04) x timeFactor` below 10 C | 30% |
| Heat / dry / wet | bounded shares | combined cap 85% |
| Bruise floor | `min(0.6, bruise x (1 + min(1, days/30) x 0.2) + chillingShare)` | 60% |
| Grade from holding | `chilled` if below band, `rotted` at >=20% loss | - |

Each share is monotone in exposure and rounded at the lot boundary; a caller label cannot clear a persisted bruise/chilling floor because `advanceStoredCropQuality` keeps the max of prior and new shares.
