# Deer - findings and fixes

Ranked findings for the `deer` pressure audit. Evidence classes: source-verified unless marked.
No Critical finding (no core-loop blocker, state corruption, harness crash or money mint was found).

## WLD-deer-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:777-782` (no-op) with `src/farmbench/tools/registry/wildlife.ts:47,101-102`.
- **What:** On an unseamed field whose draw is all zero (any fallow/unplanted field, or an out-of-season non-host), `recordWildlifeObservation` returns the unchanged state, but `scout_wildlife` still posts the scouting fee and returns `seamActive: true`, `damageModelActivated: true`. The agent pays and is told the damage model is live when no seam or observation exists; `get_wildlife_status` then reports `seamActive: false`.
- **Why it matters:** Materially misleading and a cash sink; repeated scouts on an unplanted field always burn money with no information.
- **Fix:** In `registry/wildlife.ts`, after `recorded.ok`, compare `recorded.state === state` (or have `recordWildlifeObservation` return a `recorded: boolean`); if nothing was recorded, return the unchanged state with a specific code such as `NO_WILDLIFE_OBSERVATION` (or skip the ledger post and report `seamActive: false`, `damageModelActivated: false`). Optionally require a planted stand before charging.
- **Positive regression:** scout a planted corn field in deer season with a non-zero draw -> fee charged, observation stored, `seamActive: true`.
- **Negative regression:** scout an unplanted field -> no ledger post (or explicit `NO_WILDLIFE_OBSERVATION`), `seamActive: false`; cash unchanged.
- **Re-verified:** `src/farmbench/engine/wildlife.ts:777-782` still returns the unchanged state for an unseamed all-zero observation, while `src/farmbench/tools/registry/wildlife.ts:47,101-102` still charges and returns `seamActive:true`, `damageModelActivated:!seamWasActive` (source-verified). The prompt note that WLD-*-08 is resolved only holds at the engine boundary; the tool defect remains. Same defect/fix as WLD-crow-H1, WLD-goose-H1 and WLD-RABBIT-01 - fix once in the shared handler.

## WLD-deer-M1 (Medium; corrected arithmetic) - Payback guard annualises with the global damage cap, not the deer band

- **Severity:** Medium
- **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:322-339`, `366-404` (via `wildlifeExposureDaysForSpecies` `wildlife.ts:311`).
- **What:** `maxYieldLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE=0.18, damagePerAnimalDay x 120)`. For every species this clamps to 0.18, so the threshold and preventable-loss figures are species-independent in the cap. Deer's actual per-day band is 0.045, so at pressure 1 the fence's real preventable value is 3,510 c/acre against its 5,200 c/acre cost, yet the guard computes 14,040 c/acre and can approve it.
- **Why it matters:** The guard that is supposed to stop uneconomic purchases can approve one; the 120-day exposure convention is not reconciled with the per-day quality path.
- **Fix:** Use the species band (not the multi-species cap) for the per-species threshold, or document/calibrate the exposure-day conversion explicitly in `economicThresholdForSpecies` / `wildlifeTreatmentDecision`; add a unit test asserting a control is not approved when `cropValue x speciesDamage x efficacy < cost`.
- **Positive regression:** low pressure deer field -> `treat: false` for `deer_fence`.
- **Negative regression:** construct pressure where the fence's species-band preventable loss < cost -> guard must refuse (`BELOW_ECONOMIC_THRESHOLD`).
- **Re-verified:** `wildlife.ts:311-318` still caps exposure at 120 days even though the deer band (days 61-359) overlaps the 0-365 window for 299 days; `wildlife.ts:366-377` still clamps the summed per-target loss at 0.18 (source-verified).
- **Correction (enhancement pass):** the 3,510 c/acre figure is the **one-day** peak preventable value at pressure 1 (`0.045 x 0.78 x 100,000`), not a season total. `wildlifeTreatmentDecision` for `deer_fence` computes `min(0.18, 0.045 x 120) = 0.18` -> 14,040 c/acre preventable and a 0.370 threshold. `seasonQualityIndex` averages daily quality (`phenology.ts:943-976`), so realized mean loss is seasonal-mean pressure x 0.045, far below the one-time 0.18 the decision prices. The guard can therefore approve a fence whose season-integrated benefit is below its 5,200 c/acre cost.
- **Fix assessment:** Needs improvement. Using the species band alone leaves the outer 0.18 clamp in place; price payback from the same season-averaged loss the damage path realizes (or stop multiplying a per-day factor by exposure days). Regression: a high one-day draw with a low seasonal mean must not report a full 18% preventable loss; season-integrated preventable < cost must refuse.

## WLD-deer-M2 - Schema admits payback aliases the handler ignores

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` (`advisoryOnly`, `advisory_only`, `enforcePayback`, `enforce_payback`) vs `src/farmbench/tools/registry/wildlife.ts:140` (reads only `input['advisoryOnly']`).
- **What:** A caller sending `advisory_only: true` or `enforcePayback: false` passes validation but is still enforced, because the handler does not read those aliases.
- **Why it matters:** Advertised argument surface disagrees with behaviour; an agent cannot turn the guard off through the documented aliases.
- **Fix:** In `registry/wildlife.ts`, read `input['advisoryOnly'] ?? input['advisory_only'] ?? (input['enforcePayback'] === false || input['enforce_payback'] === false ? true : undefined)` and pass the resolved boolean; or remove the unread aliases from `CROSSFIX_HANDLER_ARG_KEYS`.
- **Positive regression:** `advisory_only: true` on a below-threshold control -> install succeeds and `economicPaybackAdvisoryOnly: true`.
- **Negative regression:** default call below threshold -> `BELOW_ECONOMIC_THRESHOLD`, cash unchanged.
- **Re-verified:** `input-schema-fallbacks.ts:115-120` still admits the four spellings and `registry/wildlife.ts:140` still reads only `input['advisoryOnly']` (source-verified). Fix valid; one shared-handler fix also resolves the crow/goose/rabbit duplicates.

## WLD-deer-M3 - Install payback falls back to hidden pressure and a default seed

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:672-683`, `676` (`options.seed ?? 'farmbench'`); caller `registry/wildlife.ts:141`.
- **What:** With a seam but no fresh observation, the decision uses hidden `wildlifePressure`, and if `context.seed` is absent it uses the literal `'farmbench'`, which may not be the run seed. The purchase guard can therefore approve/refuse based on pressure the agent cannot see and that may be wrong for the run.
- **Why it matters:** Hidden state and caller-forged value drive an economic decision; contradicts "scout first" guidance.
- **Fix:** When no fresh observation exists, refuse with `NO_FRESH_OBSERVATION` (or require `advisoryOnly`) instead of reading hidden pressure; never default the seed inside the engine - make it a required option.
- **Positive regression:** fresh observation present -> decision uses observed values.
- **Negative regression:** seam but stale/absent observation -> specific rejection, no hidden-pressure read.
- **Re-verified:** `wildlife.ts:672-676` still reads hidden pressure with `options.seed ?? 'farmbench'`; `registry/wildlife.ts:141` passes `context?.seed ?? 'farmbench'` (source-verified).
- **Correction (enhancement pass):** scope is incomplete. `get_wildlife_status` has the same fallback (`registry/wildlife.ts:178,184-188`) and prices every control's payback from it (`:236-245`), so exact hidden pressure is readable without a scout there too.

## WLD-deer-L1 - Scout ignores noise/sensor input and owner hours

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,103-105`; compare `src/farmbench/tools/registry/info-economy.ts:626-641`.
- **What:** `noiseMultiplier` is hardcoded to 1 and the input is reported as ignored; `scoutingOwnerHours` is never consumed, unlike `scout_field`.
- **Fix:** Consume `scoutingOwnerHours(field.acres)` via `ownerHoursError`, and honour or remove the `noiseMultiplier` alias.
- **Positive regression:** low owner hours -> scouting rejected with the standard hours code.
- **Negative regression:** passing `noiseMultiplier` changes the returned noise (or is rejected as unknown).
- **Re-verified:** `registry/wildlife.ts:46` still hardcodes `noiseMultiplier = 1`; `:103-105` only echoes `ignoredArgs`; no `scoutingOwnerHours` call exists in the handler. The live comparison is `scout_field_visit` (`registry/info-economy.ts:592-641`, hours `:627`, error `:638`) (source-verified).

## WLD-deer-L2 - Per-species threshold reuses the global damage cap

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:332-335`.
- **What:** `maxYieldLossPct` is clamped by the shared 0.18 cap, so the species threshold does not reflect the deer band (0.045). Same root as M1 but the localized formula issue.
- **Fix:** As M1.
- **Re-verified:** `wildlife.ts:332-335` still clamps `0.045 x 120 = 5.4` to 0.18 (source-verified). Canonical ID WLD-deer-M1; apply one fix.

## WLD-deer-L3 - Alert omits threshold and active controls

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:839-845`.
- **What:** The alert message includes species, pressure and enabling tool but not the economic threshold or the active-control list that stage 6 asks for (status tool does include them).
- **Fix:** Include `economicThresholdForSpecies(speciesId)` and the active control ids/efficacy in the alert payload.
- **Positive regression:** alert data contains threshold and controls.
- **Negative regression:** no alert when pressure < 0.3 or no fresh observation.
- **Re-verified:** `wildlife.ts:839-845` still publishes only id/kind/message/severity/enablingTool (with `requires` on the complaint alert); no threshold or active-control list (source-verified).

## WLD-deer-L4 - Prompt premise drift (cap, formula, active days)

- **Severity:** Low
- **Evidence:** historical (prompt) vs source-verified
- **Where:** `prompts/plan-prompt/wildlife-01-deer.md:3,42-48` vs `src/farmbench/engine/wildlife.ts:154,223-228`.
- **What:** The prompt says `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` and `0.25 + 0.75x` seasonal pressure; source (and `lat.md/precision-agronomy.md:81`) use 0.18 and a triangular band with no baseline.
- **Fix:** Update the prompt/audit premise to the current constants; no source change.
- **Positive regression:** n/a (documentation).
- **Negative regression:** n/a.
- **Re-verified:** `prompts/plan-prompt/wildlife-01-deer.md:3,42-48` still states 0.4 and `0.25 + 0.75x`; source `wildlife.ts:154,223-228` has 0.18 and `raw x seasonal` (source-verified vs historical). The prompt's stage-1 claim that observation caps are state-derived is also false - 4/12/30 are constants (`wildlife.ts:139-148`).

## Enhancement pass summary

Re-verified all 8 findings against current source. No runtime probe: seed 42, current ruleset, "standard diversified farm", horizon 365 days; runtime not re-probed.

- **Confirmed (6):** WLD-deer-H1, WLD-deer-M2, WLD-deer-L1, WLD-deer-L2 (canonical M1), WLD-deer-L3, WLD-deer-L4.
- **Corrected (2):** WLD-deer-M1 (one-day vs season arithmetic; fix assessed `Needs improvement`), WLD-deer-M3 (scope also covers `get_wildlife_status`).
- **Invalidated (0).**
- **Superseded (0 counted separately).** WLD-deer-L2 shares WLD-deer-M1's root cause.
- **New (0).** No additional source-verified defect in the deer area beyond the cross-target attribution already reported as WLD-RABBIT-08.
- **Needs-runtime (0).** Fence profitability and a fixed-seed year remain runtime questions.
