# Goose - findings and fixes

Ranked findings for the `goose` pressure audit. Evidence classes: source-verified unless marked.
No Critical finding (no core-loop blocker, state corruption, harness crash or money mint found).

## WLD-goose-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:777-782` with `src/farmbench/tools/registry/wildlife.ts:47,101-102`.
- **What:** On an unseamed field with an all-zero draw (fallow/unplanted, or fully out of season), `recordWildlifeObservation` is a no-op yet `scout_wildlife` posts the fee and returns `seamActive: true`, `damageModelActivated: true`; `get_wildlife_status` then shows `seamActive: false`.
- **Why:** Materially misleading cash sink.
- **Fix:** Detect the unchanged state (or return `recorded` from the engine) and skip the ledger post, returning `NO_WILDLIFE_OBSERVATION` / `seamActive:false`; optionally require a planted stand.
- **Positive regression:** planted wheat in season -> fee charged, record stored, `seamActive:true`.
- **Negative regression:** unplanted field -> no ledger post (or explicit code), cash unchanged.
- **Re-verified:** `src/farmbench/engine/wildlife.ts:777-782` still returns the unchanged state for an unseamed all-zero observation, while `src/farmbench/tools/registry/wildlife.ts:47,101-102` still charges and returns `seamActive:true`, `damageModelActivated:!seamWasActive` (source-verified). The prompt note that WLD-*-08 is resolved only holds at the engine boundary. Same defect/fix as WLD-crow-H1, WLD-deer-H1 and WLD-RABBIT-01: fix once in the shared handler.

## WLD-goose-M1 (Medium; corrected arithmetic) - Payback guard annualises with the global cap, not the goose band

- **Severity:** Medium | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:322-339`, `366-404`.
- **What:** `maxLoss = min(0.18, 0.03 x 120) = 0.18` for every species. `bird_netting` costs 3,400 c/acre but its maximum goose-only preventable loss is 2,100 c/acre; the guard computes 12,600 and can approve it.
- **Why:** The economic guard can approve a control that cannot repay from goose alone.
- **Fix:** Use the species band for the per-species threshold, or explicitly calibrate/document the exposure-day conversion; add a test that refuses a control when `cropValue x speciesDamage x efficacy < cost`.
- **Positive regression:** low pressure -> `treat:false` for netting.
- **Negative regression:** species-band preventable < cost -> `BELOW_ECONOMIC_THRESHOLD`.
- **Re-verified:** `wildlife.ts:311-318` still caps exposure at 120; the goose band/window overlap (days 31-150) is exactly 120, so the exposure count happens to match goose even though it is not derived from the overlap (source-verified).
- **Correction (enhancement pass):** the 2,100 c/acre figure is the **one-day** peak preventable share at pressure 1 (`0.03 x 0.7 x 100,000`), not a season total; the guard's 12,600 is `0.18 x 0.7 x 100,000`. Since `0.03 x 120 = 3.6` exceeds 0.18, the cap is reached at goose pressure 0.05 and `treat` degenerates to a 0.270 threshold test. `seasonQualityIndex` averages daily quality (`phenology.ts:943-976`), so realized mean loss is far below 0.18.
- **Fix assessment:** Needs improvement. Species-band pricing alone does not remove the outer 0.18 clamp; use the season-averaged loss for payback or stop multiplying a per-day factor by exposure days. Regression: high one-day draw with low seasonal mean must not report full 18%; season-integrated preventable < cost must refuse.

## WLD-goose-M2 - Schema admits payback aliases the handler ignores

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` vs `src/farmbench/tools/registry/wildlife.ts:140`.
- **What:** `advisory_only`, `enforcePayback`, `enforce_payback` validate but are not read; only `advisoryOnly` is.
- **Fix:** Resolve all aliases in the handler, or drop the unread ones from `CROSSFIX_HANDLER_ARG_KEYS`.
- **Positive regression:** `advisory_only:true` below threshold -> install succeeds with advisory flag.
- **Negative regression:** default below threshold -> refusal, no cash movement.
- **Re-verified:** `input-schema-fallbacks.ts:115-120` still admits the four spellings; `registry/wildlife.ts:140` still reads only `input['advisoryOnly']` (source-verified). Fix valid; one shared-handler fix resolves the crow/deer/rabbit duplicates.

## WLD-goose-M3 - Install payback falls back to hidden pressure and a default seed

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:672-683,676`.
- **What:** Without a fresh observation the decision reads hidden `wildlifePressure` and uses `'farmbench'` when `context.seed` is absent.
- **Fix:** Require a fresh observation (else `NO_FRESH_OBSERVATION`) or advisory mode; make the seed a required option.
- **Positive regression:** fresh observation -> uses observed values.
- **Negative regression:** no fresh observation -> specific rejection, no hidden read.
- **Re-verified:** `wildlife.ts:672-676` still reads hidden pressure with `options.seed ?? 'farmbench'`; `registry/wildlife.ts:141` still defaults the seed (source-verified).
- **Correction (enhancement pass):** scope is incomplete - `get_wildlife_status` also reads hidden pressure (`registry/wildlife.ts:178,184-188`) and derives control payback from it (`:236-245`).

## WLD-goose-M4 (Medium; 60 -> 59 days) - Seasonal pressure extends past the damage window

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:45-54` (`vulnerableToDay:150`) vs `wildlife.ts:223-228` (band to 210) and `wildlifeVulnerableOnDay` (`:488-500`).
- **What:** Days 151-210 report goose pressure to scouting and to the install decision's `targetObservedPressure`, but damage is gated off after day 150, so an agent can buy a control for pressure that cannot cause damage.
- **Why:** Partial mechanic / misleading observation.
- **Fix:** Align `vulnerableToDay` with the seasonal band (or make pressure zero outside the vulnerable window), and use `wildlifeVulnerableOnDay` when pricing the install decision.
- **Positive regression:** day 120 (inside both) -> pressure drives damage and recommendations.
- **Negative regression:** day 180 -> either pressure is zero or the decision reports `outsideDamageWindow` and does not recommend treatment.
- **Re-verified:** `wildlife.ts:223-228` still gives a non-zero band for `|day-120| < 90`, while `wildlifeVulnerableOnDay` (`:488-500`) still stops damage at `vulnerableToDay = 150` (source-verified).
- **Correction (enhancement pass):** the precise mismatch is days **151-209** (59 positive run days), not 151-210: day 210 has a zero band (`|210-120| = 90`).
- **Fix assessment:** Needs improvement. Extending `vulnerableToDay` to the band would widen real damage; the profile comment (`:29-33`) treats the window as the intended container around the peak. Prefer zeroing pressure outside the window, or gating scouting/decision on `wildlifeVulnerableOnDay`, and keep the damage window unchanged. Regression: in-window damage unchanged; day 180 reports `outsideDamageWindow`.

## WLD-goose-L1 - Scout ignores noise/sensor input and owner hours

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,103-105`; compare `registry/info-economy.ts:626-641`.
- **What:** `noiseMultiplier` hardcoded to 1; `scoutingOwnerHours` not consumed unlike `scout_field`.
- **Fix:** Consume owner hours via `ownerHoursError`; honour or remove the noise alias.
- **Positive regression:** low owner hours -> standard hours rejection.
- **Negative regression:** noise arg changes result or is rejected.
- **Re-verified:** `registry/wildlife.ts:46` still hardcodes `noiseMultiplier = 1`; `:103-105` only echoes `ignoredArgs`; no `scoutingOwnerHours` call exists. Live comparison: `scout_field_visit` (`registry/info-economy.ts:592-641`, hours `:627`, error `:638`) (source-verified).

## WLD-goose-L2 - Per-species threshold reuses the global damage cap

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:332-335`.
- **What:** The threshold does not reflect the goose band (0.03). Same root as M1.
- **Fix:** As M1.
- **Re-verified:** `wildlife.ts:332-335` still clamps `0.03 x 120 = 3.6` to 0.18 (source-verified). Canonical ID WLD-goose-M1; apply one fix.

## WLD-goose-L3 - Alert omits threshold and active controls

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:839-845`.
- **Fix:** Include `economicThresholdForSpecies` and active control ids/efficacy in the alert payload.
- **Positive regression:** alert contains threshold and controls.
- **Negative regression:** no alert below 0.3 pressure or without a fresh observation.
- **Re-verified:** `wildlife.ts:839-845` still publishes only id/kind/message/severity/enablingTool (plus `requires` on the complaint alert) (source-verified).

## WLD-goose-L4 - Prompt premise drift (cap, formula, active days)

- **Severity:** Low | **Evidence:** historical vs source-verified
- **Where:** `prompts/plan-prompt/wildlife-02-goose.md:3,42-48` vs `src/farmbench/engine/wildlife.ts:45-54,154,223-228`.
- **What:** Prompt says cap 0.4, `0.25 + 0.75x` seasonal formula and active days 0-45; source uses 0.18, a triangular band and a 0-150 window (band 30-210).
- **Fix:** Update the prompt/audit premise; no source change.
- **Re-verified:** `prompts/plan-prompt/wildlife-02-goose.md:3,42-48` still states the stale figures; `wildlife.ts:45-54,154,223-228` has the current ones (source-verified vs historical). The prompt's state-derived observation-cap premise is also false: 4/12/30 are constants (`wildlife.ts:139-148`).

## Enhancement pass summary

Re-verified all 9 findings against current source. No runtime probe: seed 42, current ruleset, "standard diversified farm", horizon 365 days; runtime not re-probed.

- **Confirmed (6):** WLD-goose-H1, WLD-goose-M2, WLD-goose-L1, WLD-goose-L2 (canonical M1), WLD-goose-L3, WLD-goose-L4.
- **Corrected (3):** WLD-goose-M1 (one-day vs season arithmetic; fix assessed `Needs improvement`), WLD-goose-M3 (scope also covers `get_wildlife_status`), WLD-goose-M4 (60 -> 59 positive days, 151-209).
- **Invalidated (0).**
- **Superseded (0 counted separately).** WLD-goose-L2 shares WLD-goose-M1's root cause.
- **New (0).** No additional source-verified defect in the goose area beyond the cross-target attribution already reported as WLD-RABBIT-08.
- **Needs-runtime (0).** Netting profitability and a fixed-seed year remain runtime questions.
