# gray_leaf_spot - findings and fixes

Ranked findings for the `gray_leaf_spot` audit. Source-verified unless noted; runtime not re-probed. No Critical or High finding.

## WLD-GLS-M1 - Harvest disease loss can be priced with the wrong profile

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1013-1028`.
- **What:** `profileForCropState` returns the persisted profile id immediately. If `settledPestProfileId` is an insect (e.g. `corn_rootworm`), `candidate.kind !== 'disease'` and the local `profile` becomes `undefined`, so `diseaseSeverityYieldFactor(diseasePressure, undefined)` uses the 0.25 default instead of gray leaf spot's 0.18. The disease is over-priced by 39% at equal pressure.
- **Fix:** when the pressure is disease pressure, select the disease profile for the host (ignore a persisted non-disease id), or resolve the profile from the pressure guild.
- **Positive regression:** persisted rootworm id + disease pressure 0.5 -> factor uses 0.18.
- **Negative regression:** no disease pressure -> no disease factor regardless of the persisted id.

## WLD-GLS-L1 - Threshold alert collapses all guilds to one scalar

- **Severity:** Low | **Where:** `src/farmbench/engine/pests.ts:656-688`; `src/farmbench/tools/registry/field-work.ts:915-940`.
- **What:** `scout_field` stores `max(weeds, insects, disease)` and the alert feeds it as every guild, so the selected profile can differ from the observed guild.
- **Fix:** persist per-guild pressure (or the profile id) and alert on it.
- **Positive regression:** high disease, low insect -> gray leaf spot alert.
- **Negative regression:** high insect only -> no gray leaf spot alert.

## WLD-GLS-L2 - No beneficial organism targets gray leaf spot

- **Severity:** Low | **Where:** `src/farmbench/engine/beneficials.ts:24-60,360-383`.
- **What:** every beneficial target is an insect id, so `beneficialSuppression(field,'gray_leaf_spot',clock)` is exactly 1. Releases cannot help this disease (biologically expected).
- **Fix:** none required for realism; if a biological is intended, add a disease-targeting profile and register its evidence. Otherwise document the gap in status.
- **Positive regression:** a release targeting this profile reduces its quality loss (only if a profile is added).
- **Negative regression:** an unrelated release leaves the factor at 1.

## WLD-GLS-L3 - No corn fungicide window despite a three-stage disease

- **Severity:** Low | **Where:** `src/farmbench/engine/pests.ts:1250-1291` (`CROP_SPRAY_WINDOWS` has dry_bean, barley, potato only).
- **What:** `cropSprayWindowAlert` can never fire for corn, so gray leaf spot has no time-boxed window alert; only the generic threshold alert exists.
- **Fix:** add a corn/gray-leaf-spot rule with a stage-based window and the 0.22 action pressure.
- **Positive regression:** inside the window at >= 0.22 pressure -> alert with deadline and `spray_field`.
- **Negative regression:** outside the window or below pressure -> no alert.

## WLD-GLS-L4 - Profile treatment cost is advisory, not the ledger charge

- **Severity:** Low | **Where:** `pests.ts:304-312` versus `src/farmbench/tools/registry-work-orders.ts:1790-2070`.
- **What:** the 3,000 c/acre constant drives threshold advice; `pestTreatmentChargeCents` is billed only for completed weed passes (`src/farmbench/engine/agronomy.ts:775-815`), while a disease spray posts catalog product plus application.
- **Fix:** use the catalog-derived spray cost in the threshold, or label the profile figure provisional.
- **Regression:** threshold cost equals the charge; caller cost/efficacy still rejected.

## WLD-GLS-L5 - The live pressure "accumulator" is one day deep

- **Severity:** Low | **Where:** `src/farmbench/engine/agronomy.ts:912-944`; `src/farmbench/engine/pests.ts:87-116`.
- **What:** each tick restarts from fixed base pressure, so the pressure is a daily closed form rather than a persisted epidemic; the persisted infection pressure is a separate value.
- **Fix:** persist the accumulator on the stand or document the model.
- **Regression:** multi-day pressure rises until a spray and drops after; determinism preserved.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior findings: no-beneficial (L2), advisory band (L1 family), alert collapse (L1), resistance projection (stage 7), treatment cost (L4), wrong-profile harvest (M1) all re-derived. New: L3 (no corn window), L5 (one-day accumulator). No finding invalidated; no new Critical.
