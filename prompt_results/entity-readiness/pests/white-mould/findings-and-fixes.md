# white_mould - findings and fixes

Ranked findings for the `white_mould` audit. Source-verified unless noted; runtime not re-probed. No Critical or High finding.

## WLD-WM-M1 - No soybean fungicide window for white mould

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/pests.ts:1250-1291` (`CROP_SPRAY_WINDOWS` has dry_bean, barley, potato only).
- **What:** `cropSprayWindowAlert` can never fire for soybean, so the flowering/grain-fill window that is exactly white mould's susceptible period is never surfaced as a deadline. Only the generic threshold alert exists.
- **Fix:** add a soybean rule bound to `white_mould` with a flowering-relative window and the 0.2 action pressure.
- **Positive regression:** inside the window at >= 0.2 pressure -> alert with deadline and `spray_field`.
- **Negative regression:** outside the window or below pressure -> no alert.

## WLD-WM-M2 - Persisted infection pressure is last-value (zeroed at maturity), and scouting exposes a generic scalar instead

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-zones.ts:1926-1966,1797-1833`; `src/farmbench/engine/agronomy.ts:1934-1936,2035`; `src/farmbench/tools/registry/field-work.ts:915-940`.
- **What:** `stand.infectionPressure` is overwritten every tick with the current value. When the stand reaches `mature`, no soybean disease profile matches the stage, so it is written as 0. Harvest then books no disease factor or pest economics (`crop-completion-harvest.ts:1004-1028`), even after a heavily infected season (the season quality history still carries the daily loss). Meanwhile `scout_field` records `max(weeds, insects, disease)` from the seeded pressure model, not the persisted white-mould infection pressure, so the agent cannot see the number that will settle.
- **Fix:** persist a seasonal maximum (or accumulate) infection pressure separately from the daily value, and have scouting report the persisted per-disease pressure.
- **Positive regression:** a high-infection season harvested at maturity still prices the white-mould loss once.
- **Negative regression:** a clean season has zero pressure and no loss.

## WLD-WM-M3 - Harvest profile resolution can fall back to the 0.25 default instead of white mould's 0.22

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1013-1028`.
- **What:** with no persisted profile id (or a persisted non-disease id), `profileForCropState(soybean, disease pressure, {stage})` at the harvest stage can exclude white mould (mature is outside flowering/grain_fill). `profile` is then undefined and `diseaseSeverityYieldFactor` uses its 0.25 default rather than 0.22, over-pricing the disease by ~14% at equal pressure.
- **Fix:** resolve the disease profile from the disease pressure guild without the current-stage gate at harvest (or persist the profile with its pressure).
- **Positive regression:** harvest at mature stage with disease pressure 0.5 uses 0.22.
- **Negative regression:** no disease pressure -> no disease factor.

## WLD-WM-L1 - Threshold alert always uses the provisional 100,000 crop value

- **Severity:** Low | **Where:** `src/farmbench/engine/pests.ts:679-688`; `src/farmbench/engine/observe-views.ts:4426` (no catalog argument).
- **What:** `pestCropValueCentsPerAcre` exists but the observation call site cannot pass a catalog, so the fallback constant is always used.
- **Fix:** pass the catalog at the observation call site, or document the constant.
- **Regression:** a catalog-backed value changes the threshold for a valuable crop; without a catalog the fallback is explicit.

## WLD-WM-L2 - Threshold alert collapses all guilds to one scalar

- **Severity:** Low | **Where:** `pests.ts:656-688`; `src/farmbench/tools/registry/field-work.ts:915-940`.
- **Fix:** persist per-guild pressure and alert on it.
- **Regression:** high disease only -> white mould alert; high insect only -> no white mould alert.

## WLD-WM-L3 - Profile treatment cost is advisory, not the ledger charge

- **Severity:** Low | **Where:** `pests.ts:304-312` versus `src/farmbench/tools/registry-work-orders.ts:1790-2070`.
- **What:** the 2,800 c/acre constant drives threshold advice; `pestTreatmentChargeCents` is billed only for completed weed passes (`src/farmbench/engine/agronomy.ts:775-815`), while a white-mould spray posts catalog product plus application.
- **Fix:** use the catalog-derived spray cost in the threshold, or label it provisional.
- **Regression:** threshold cost equals the charge; caller cost/efficacy still rejected.

## WLD-WM-L4 - No beneficial targets white mould

- **Severity:** Low | **Where:** `src/farmbench/engine/beneficials.ts:24-60,360-383`.
- **What:** every beneficial target is an insect id, so releases are exactly neutral for this disease (biologically expected).
- **Fix:** none required for realism; document the closed path in status if desired.
- **Regression:** an unrelated release leaves the suppression at 1.

## WLD-WM-L5 - The live pressure "accumulator" is one day deep

- **Severity:** Low | **Where:** `src/farmbench/engine/agronomy.ts:912-944`; `src/farmbench/engine/pests.ts:87-116`.
- **Fix:** persist the accumulator or document the closed-form model.
- **Regression:** multi-day pressure rises until a spray and drops after; determinism preserved.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior WM-1 (window) -> M1, WM-2 (scouting generic pressure) -> M2 (now joined with the last-value harvest erasure), WM-3 (stage gate) -> M3, WM-4 (pest economics metadata) noted, WM-5 (daily growth caller) -> stage 3, WM-6 (treatment cost) -> L3, WM-7 (alert crop value) -> L1. New: L5 (one-day accumulator). No finding invalidated; no new Critical.
