# Crow - findings and fixes

Ranked findings for the `crow` pressure audit. Evidence classes: source-verified unless marked.
No Critical finding (no core-loop blocker, state corruption, harness crash or money mint found).

## WLD-crow-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:777-782` with `src/farmbench/tools/registry/wildlife.ts:47,101-102`.
- **What:** On an unseamed field with an all-zero draw (fallow/unplanted, or fully out of season), `recordWildlifeObservation` is a no-op yet `scout_wildlife` posts the fee and returns `seamActive: true`, `damageModelActivated: true`; `get_wildlife_status` then shows `seamActive: false`.
- **Why:** Materially misleading cash sink.
- **Fix:** Detect the unchanged state (or return `recorded` from the engine) and skip the ledger post, returning `NO_WILDLIFE_OBSERVATION` / `seamActive:false`; optionally require a planted stand.
- **Positive regression:** planted sunflower in season -> fee charged, record stored, `seamActive:true`.
- **Negative regression:** unplanted field -> no ledger post (or explicit code), cash unchanged.
- **Re-verified:** `src/farmbench/engine/wildlife.ts:777-782` still returns `{ok:true,state}` unchanged for an unseamed all-zero observation, and `src/farmbench/tools/registry/wildlife.ts:47,101-102` still posts the fee and returns `seamActive:true`, `damageModelActivated:!seamWasActive` (source-verified). The engine-side "resolution" claimed in the prompt notes is therefore incomplete at the tool layer. Same defect and same fix as WLD-deer-H1, WLD-goose-H1 and WLD-RABBIT-01: fix once in the shared `scout_wildlife` handler.

## WLD-crow-M1 (Medium; corrected arithmetic) - Payback guard annualises with the global cap, not the crow band

- **Severity:** Medium | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:322-339`, `366-404`, `wildlifeExposureDaysForSpecies` (`:311`).
- **What:** `maxLoss = min(0.18, 0.025 x 120) = 0.18`. `bird_netting` costs 3,400 c/acre but its crow-only quality-path preventable loss is at most 1,750 c/acre; the guard computes 12,600 and can approve it. Also, actual damage-season overlap is 160 days (band 100-300 intersect window 40-260) but the exposure convention uses 120.
- **Why:** The economic guard can approve a control that does not repay from the crow quality path alone, and the exposure convention is not derived from the window.
- **Fix:** Use the species band for the per-species threshold and derive exposure days from the actual band/window overlap (or document the 120-day convention); add a test that refuses a control when `cropValue x speciesDamage x efficacy < cost`.
- **Positive regression:** low pressure -> `treat:false`.
- **Negative regression:** species-band preventable < cost -> `BELOW_ECONOMIC_THRESHOLD`.
- **Re-verified:** `wildlife.ts:311-318` still caps exposure at 120 days; band/window overlap for crow is 160 positive days (days 101-260), so the cap is not derived from the season (source-verified).
- **Correction (enhancement pass):** the 1,750 c/acre figure is the **one-day** peak preventable share at pressure 1 (`0.025 x 0.7 x 100,000`), not a season total. The guard's 12,600 c/acre is `0.18 x 0.7 x 100,000`, and because `0.025 x 120 = 3` already exceeds the 0.18 cap, it is identical for any crow pressure >= 0.06 - `treat` degenerates to a pressure-threshold test at 0.270. `seasonQualityIndex` averages daily quality (`src/farmbench/engine/phenology.ts:943-976`), so the realized mean quality loss is the seasonal-mean pressure x 0.025, far below 0.18. `wildlifeTreatmentDecision` also sums both `bird_netting` targets (crow and goose, `:359-376`), so the cap is reached even sooner when goose pressure is non-zero.
- **Fix assessment:** Needs improvement. Using the species band alone does not fix the saturation, because the outer `Math.min(MAX_WILDLIFE_DAMAGE_SHARE, ...)` still clamps every species. Use one loss authority for the payback and damage paths: price preventable loss from the seasonal-mean daily factor (the same averaging as `seasonQualityIndex`) and derive exposure from band intersect window intersect stand, or document that the 0.18 is a one-time ceiling and stop multiplying by exposure days. Regression scenarios: low seasonal pressure with a high one-day draw must not report a full 18% preventable loss; a control whose season-integrated preventable loss is below cost must get `BELOW_ECONOMIC_THRESHOLD`.

## WLD-crow-M2 - Schema admits payback aliases the handler ignores

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` vs `src/farmbench/tools/registry/wildlife.ts:140`.
- **What:** `advisory_only`, `enforcePayback`, `enforce_payback` validate but are not read; only `advisoryOnly` is.
- **Fix:** Resolve all aliases in the handler, or drop the unread ones from `CROSSFIX_HANDLER_ARG_KEYS`.
- **Positive regression:** `advisory_only:true` below threshold -> install succeeds with advisory flag.
- **Negative regression:** default below threshold -> refusal, no cash movement.
- **Re-verified:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` still lists `enforcePayback`, `enforce_payback`, `advisoryOnly`, `advisory_only`, while `src/farmbench/tools/registry/wildlife.ts:140` reads only `input['advisoryOnly']` (source-verified). This contradicts the prompt note that WLD-*-05/09 are resolved. Fix is valid as written; the same handler is shared by all four wildlife reports, so one fix resolves the duplicate findings in deer/goose/rabbit.

## WLD-crow-M3 - Install payback falls back to hidden pressure and a default seed

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:672-683,676`.
- **What:** Without a fresh observation the decision reads hidden `wildlifePressure` and uses `'farmbench'` when `context.seed` is absent.
- **Fix:** Require a fresh observation (else `NO_FRESH_OBSERVATION`) or advisory mode; make the seed a required option.
- **Positive regression:** fresh observation -> uses observed values.
- **Negative regression:** no fresh observation -> specific rejection, no hidden read.
- **Re-verified:** `wildlife.ts:672-676` still falls back to `wildlifePressure(options.seed ?? 'farmbench', ...)`; `registry/wildlife.ts:141` still passes `context?.seed ?? 'farmbench'` (source-verified).
- **Correction (enhancement pass):** scope is incomplete. `get_wildlife_status` makes the same hidden-pressure fallback (`src/farmbench/tools/registry/wildlife.ts:178,184-188`) and derives per-control payback from it at `:236-245`, so the exact hidden pressure is also readable without a scout. Fix should cover both the install and status read paths.

## WLD-crow-M4 (Medium; 40 -> 39 days) - Seasonal pressure extends past the damage window

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:55-64` (`vulnerableToDay:260`) vs `wildlife.ts:223-228` (band to 300) and `wildlifeVulnerableOnDay` (`:488-500`).
- **What:** Days 261-300 report crow pressure to scouting and to the install decision's `targetObservedPressure`, but `wildlifeFieldFactor` damage is gated off after day 260. (The sunflower harvest bird path is independent of this window.)
- **Why:** Partial mechanic / misleading observation.
- **Fix:** Align `vulnerableToDay` with the band (or zero pressure outside the window) and use `wildlifeVulnerableOnDay` when pricing the install decision.
- **Positive regression:** day 200 (inside both) -> pressure drives damage and recommendations.
- **Negative regression:** day 280 -> pressure zero or decision reports `outsideDamageWindow` and does not recommend treatment.
- **Re-verified:** `wildlife.ts:223-228` still yields a non-zero band whenever `|day-200| < 100`, while `wildlifeVulnerableOnDay` (`:488-500`) still requires `day <= vulnerableToDay (260)` for damage (source-verified). Scouting and the install decision read the band-only pressure.
- **Correction (enhancement pass):** the precise mismatch is days **261-299** (39 positive run days), not 261-300: day 300 has a zero band (`|300-200| = 100`). Day 260 remains inside the window.
- **Fix assessment:** Needs improvement. Extending `vulnerableToDay` to the full band would widen real damage, while the profile comment (`:29-33`) treats the window as the intended container around the peak. Prefer zeroing/reporting pressure outside the window, or gating scouting and the install decision on `wildlifeVulnerableOnDay`, and keep the damage window unchanged. Regression: no change to in-window damage; day 280 reports `outsideDamageWindow`.

## WLD-crow-L1 - Scout ignores noise/sensor input and owner hours

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,103-105`; compare `registry/info-economy.ts:626-641`.
- **What:** `noiseMultiplier` hardcoded to 1; `scoutingOwnerHours` not consumed unlike `scout_field`.
- **Fix:** Consume owner hours via `ownerHoursError`; honour or remove the noise alias.
- **Positive regression:** low owner hours -> standard hours rejection.
- **Negative regression:** noise arg changes result or is rejected.
- **Re-verified:** `registry/wildlife.ts:46` still hardcodes `noiseMultiplier = 1` and `:103-105` only echoes `ignoredArgs`; no `scoutingOwnerHours` call exists in the handler. The comparable live path is `scout_field_visit` (`registry/info-economy.ts:592-641`, owner hours at `:627`, `ownerHoursError` at `:638`) rather than `scout_field` (source-verified).

## WLD-crow-L2 - Per-species threshold reuses the global damage cap

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:332-335`.
- **What:** The threshold does not reflect the crow band (0.025). Same root as M1.
- **Fix:** As M1.
- **Re-verified:** `wildlife.ts:332-335` still clamps `profile.damagePerAnimalDay x exposure` with `MAX_WILDLIFE_DAMAGE_SHARE`; for crow `0.025 x 120 = 3` so the cap always wins (source-verified). Same root cause as M1 - canonical ID WLD-crow-M1; apply one fix.

## WLD-crow-L3 - Alert omits threshold and active controls

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:839-845`.
- **Fix:** Include `economicThresholdForSpecies` and active control ids/efficacy in the alert payload.
- **Positive regression:** alert contains threshold and controls.
- **Negative regression:** no alert below 0.3 pressure or without a fresh observation.
- **Re-verified:** the alert pushed at `wildlife.ts:839-845` still contains only id, kind, message, severity and enablingTool; the message has pressure/species/enabling tool but no threshold or active-control list (source-verified).

## WLD-crow-L4 - Prompt premise drift (cap, formula, active days)

- **Severity:** Low | **Evidence:** historical vs source-verified
- **Where:** `prompts/plan-prompt/wildlife-03-crow.md:3,42-48` vs `src/farmbench/engine/wildlife.ts:55-64,154,223-228`.
- **What:** Prompt says cap 0.4, `0.25 + 0.75x` seasonal formula and active days 40-140; source uses 0.18, a triangular band and a 40-260 window (band 100-300).
- **Fix:** Update the prompt/audit premise; no source change.
- **Re-verified:** `prompts/plan-prompt/wildlife-03-crow.md:3,42-48` still states the stale figures; `wildlife.ts:55-64,154,223-228` still has the current ones (source-verified vs historical). The prompt's stage-1 premise that the observation caps are state-derived is also false: 4 controls / 12 observations / 30 days are module constants (`wildlife.ts:139-148`).

## Enhancement pass summary

Re-verified all 9 findings against current source. No runtime probe: seed 42, current ruleset, "standard diversified farm", horizon 365 days; runtime not re-probed.

- **Confirmed (6):** WLD-crow-H1, WLD-crow-M2, WLD-crow-L1, WLD-crow-L2 (canonical M1), WLD-crow-L3, WLD-crow-L4.
- **Corrected (3):** WLD-crow-M1 (one-day vs season arithmetic; fix assessed `Needs improvement`), WLD-crow-M3 (scope also covers `get_wildlife_status`), WLD-crow-M4 (40 -> 39 positive days, 261-299).
- **Invalidated (0).** No finding was already fixed or never true; the engine-level all-zero no-op still leaves the tool-level defect.
- **Superseded (0 counted separately).** WLD-crow-L2 shares WLD-crow-M1's root cause.
- **New (0).** No additional source-verified defect found beyond the cross-target attribution already reported as WLD-RABBIT-08.
- **Needs-runtime (0).** Economic calibration and a fixed-seed year remain runtime questions, already stated in the report.
