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

## WLD-deer-M1 - Payback guard annualises with the global damage cap, not the deer band

- **Severity:** Medium
- **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:322-339`, `366-404` (via `wildlifeExposureDaysForSpecies` `wildlife.ts:311`).
- **What:** `maxYieldLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE=0.18, damagePerAnimalDay x 120)`. For every species this clamps to 0.18, so the threshold and preventable-loss figures are species-independent in the cap. Deer's actual per-day band is 0.045, so at pressure 1 the fence's real preventable value is 3,510 c/acre against its 5,200 c/acre cost, yet the guard computes 14,040 c/acre and can approve it.
- **Why it matters:** The guard that is supposed to stop uneconomic purchases can approve one; the 120-day exposure convention is not reconciled with the per-day quality path.
- **Fix:** Use the species band (not the multi-species cap) for the per-species threshold, or document/calibrate the exposure-day conversion explicitly in `economicThresholdForSpecies` / `wildlifeTreatmentDecision`; add a unit test asserting a control is not approved when `cropValue x speciesDamage x efficacy < cost`.
- **Positive regression:** low pressure deer field -> `treat: false` for `deer_fence`.
- **Negative regression:** construct pressure where the fence's species-band preventable loss < cost -> guard must refuse (`BELOW_ECONOMIC_THRESHOLD`).

## WLD-deer-M2 - Schema admits payback aliases the handler ignores

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:115-120` (`advisoryOnly`, `advisory_only`, `enforcePayback`, `enforce_payback`) vs `src/farmbench/tools/registry/wildlife.ts:140` (reads only `input['advisoryOnly']`).
- **What:** A caller sending `advisory_only: true` or `enforcePayback: false` passes validation but is still enforced, because the handler does not read those aliases.
- **Why it matters:** Advertised argument surface disagrees with behaviour; an agent cannot turn the guard off through the documented aliases.
- **Fix:** In `registry/wildlife.ts`, read `input['advisoryOnly'] ?? input['advisory_only'] ?? (input['enforcePayback'] === false || input['enforce_payback'] === false ? true : undefined)` and pass the resolved boolean; or remove the unread aliases from `CROSSFIX_HANDLER_ARG_KEYS`.
- **Positive regression:** `advisory_only: true` on a below-threshold control -> install succeeds and `economicPaybackAdvisoryOnly: true`.
- **Negative regression:** default call below threshold -> `BELOW_ECONOMIC_THRESHOLD`, cash unchanged.

## WLD-deer-M3 - Install payback falls back to hidden pressure and a default seed

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:672-683`, `676` (`options.seed ?? 'farmbench'`); caller `registry/wildlife.ts:141`.
- **What:** With a seam but no fresh observation, the decision uses hidden `wildlifePressure`, and if `context.seed` is absent it uses the literal `'farmbench'`, which may not be the run seed. The purchase guard can therefore approve/refuse based on pressure the agent cannot see and that may be wrong for the run.
- **Why it matters:** Hidden state and caller-forged value drive an economic decision; contradicts "scout first" guidance.
- **Fix:** When no fresh observation exists, refuse with `NO_FRESH_OBSERVATION` (or require `advisoryOnly`) instead of reading hidden pressure; never default the seed inside the engine - make it a required option.
- **Positive regression:** fresh observation present -> decision uses observed values.
- **Negative regression:** seam but stale/absent observation -> specific rejection, no hidden-pressure read.

## WLD-deer-L1 - Scout ignores noise/sensor input and owner hours

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,103-105`; compare `src/farmbench/tools/registry/info-economy.ts:626-641`.
- **What:** `noiseMultiplier` is hardcoded to 1 and the input is reported as ignored; `scoutingOwnerHours` is never consumed, unlike `scout_field`.
- **Fix:** Consume `scoutingOwnerHours(field.acres)` via `ownerHoursError`, and honour or remove the `noiseMultiplier` alias.
- **Positive regression:** low owner hours -> scouting rejected with the standard hours code.
- **Negative regression:** passing `noiseMultiplier` changes the returned noise (or is rejected as unknown).

## WLD-deer-L2 - Per-species threshold reuses the global damage cap

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:332-335`.
- **What:** `maxYieldLossPct` is clamped by the shared 0.18 cap, so the species threshold does not reflect the deer band (0.045). Same root as M1 but the localized formula issue.
- **Fix:** As M1.

## WLD-deer-L3 - Alert omits threshold and active controls

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:839-845`.
- **What:** The alert message includes species, pressure and enabling tool but not the economic threshold or the active-control list that stage 6 asks for (status tool does include them).
- **Fix:** Include `economicThresholdForSpecies(speciesId)` and the active control ids/efficacy in the alert payload.
- **Positive regression:** alert data contains threshold and controls.
- **Negative regression:** no alert when pressure < 0.3 or no fresh observation.

## WLD-deer-L4 - Prompt premise drift (cap, formula, active days)

- **Severity:** Low
- **Evidence:** historical (prompt) vs source-verified
- **Where:** `prompts/plan-prompt/wildlife-01-deer.md:3,42-48` vs `src/farmbench/engine/wildlife.ts:154,223-228`.
- **What:** The prompt says `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` and `0.25 + 0.75x` seasonal pressure; source (and `lat.md/precision-agronomy.md:81`) use 0.18 and a triangular band with no baseline.
- **Fix:** Update the prompt/audit premise to the current constants; no source change.
- **Positive regression:** n/a (documentation).
- **Negative regression:** n/a.
