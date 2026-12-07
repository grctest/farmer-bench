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

## WLD-crow-M1 - Payback guard annualises with the global cap, not the crow band

- **Severity:** Medium | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:322-339`, `366-404`, `wildlifeExposureDaysForSpecies` (`:311`).
- **What:** `maxLoss = min(0.18, 0.025 x 120) = 0.18`. `bird_netting` costs 3,400 c/acre but its crow-only quality-path preventable loss is at most 1,750 c/acre; the guard computes 12,600 and can approve it. Also, actual damage-season overlap is 160 days (band 100-300 intersect window 40-260) but the exposure convention uses 120.
- **Why:** The economic guard can approve a control that does not repay from the crow quality path alone, and the exposure convention is not derived from the window.
- **Fix:** Use the species band for the per-species threshold and derive exposure days from the actual band/window overlap (or document the 120-day convention); add a test that refuses a control when `cropValue x speciesDamage x efficacy < cost`.
- **Positive regression:** low pressure -> `treat:false`.
- **Negative regression:** species-band preventable < cost -> `BELOW_ECONOMIC_THRESHOLD`.

## WLD-crow-M2 - Schema admits payback aliases the handler ignores

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` vs `src/farmbench/tools/registry/wildlife.ts:140`.
- **What:** `advisory_only`, `enforcePayback`, `enforce_payback` validate but are not read; only `advisoryOnly` is.
- **Fix:** Resolve all aliases in the handler, or drop the unread ones from `CROSSFIX_HANDLER_ARG_KEYS`.
- **Positive regression:** `advisory_only:true` below threshold -> install succeeds with advisory flag.
- **Negative regression:** default below threshold -> refusal, no cash movement.

## WLD-crow-M3 - Install payback falls back to hidden pressure and a default seed

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:672-683,676`.
- **What:** Without a fresh observation the decision reads hidden `wildlifePressure` and uses `'farmbench'` when `context.seed` is absent.
- **Fix:** Require a fresh observation (else `NO_FRESH_OBSERVATION`) or advisory mode; make the seed a required option.
- **Positive regression:** fresh observation -> uses observed values.
- **Negative regression:** no fresh observation -> specific rejection, no hidden read.

## WLD-crow-M4 - Seasonal pressure extends 40 days past the damage window

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:55-64` (`vulnerableToDay:260`) vs `wildlife.ts:223-228` (band to 300) and `wildlifeVulnerableOnDay` (`:488-500`).
- **What:** Days 261-300 report crow pressure to scouting and to the install decision's `targetObservedPressure`, but `wildlifeFieldFactor` damage is gated off after day 260. (The sunflower harvest bird path is independent of this window.)
- **Why:** Partial mechanic / misleading observation.
- **Fix:** Align `vulnerableToDay` with the band (or zero pressure outside the window) and use `wildlifeVulnerableOnDay` when pricing the install decision.
- **Positive regression:** day 200 (inside both) -> pressure drives damage and recommendations.
- **Negative regression:** day 280 -> pressure zero or decision reports `outsideDamageWindow` and does not recommend treatment.

## WLD-crow-L1 - Scout ignores noise/sensor input and owner hours

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,103-105`; compare `registry/info-economy.ts:626-641`.
- **What:** `noiseMultiplier` hardcoded to 1; `scoutingOwnerHours` not consumed unlike `scout_field`.
- **Fix:** Consume owner hours via `ownerHoursError`; honour or remove the noise alias.
- **Positive regression:** low owner hours -> standard hours rejection.
- **Negative regression:** noise arg changes result or is rejected.

## WLD-crow-L2 - Per-species threshold reuses the global damage cap

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:332-335`.
- **What:** The threshold does not reflect the crow band (0.025). Same root as M1.
- **Fix:** As M1.

## WLD-crow-L3 - Alert omits threshold and active controls

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:839-845`.
- **Fix:** Include `economicThresholdForSpecies` and active control ids/efficacy in the alert payload.
- **Positive regression:** alert contains threshold and controls.
- **Negative regression:** no alert below 0.3 pressure or without a fresh observation.

## WLD-crow-L4 - Prompt premise drift (cap, formula, active days)

- **Severity:** Low | **Evidence:** historical vs source-verified
- **Where:** `prompts/plan-prompt/wildlife-03-crow.md:3,42-48` vs `src/farmbench/engine/wildlife.ts:55-64,154,223-228`.
- **What:** Prompt says cap 0.4, `0.25 + 0.75x` seasonal formula and active days 40-140; source uses 0.18, a triangular band and a 40-260 window (band 100-300).
- **Fix:** Update the prompt/audit premise; no source change.
