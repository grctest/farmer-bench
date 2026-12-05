# 61 Findings and fixes
Severity: Critical>High>Medium>Low. M-61-1/L-61-2 are prompt-confirmed still-open, re-verified at current owners. No Critical/High found in source trace.

## M-61-1 (Medium, still open) Settlement can claim suppression with no settled pressure
Evidence: agronomy.ts:1609-1611 passes `undefined` when settledProfile undefined → beneficials.ts:336-341 iterates all crop-relevant guilds → factor<1 → agronomy.ts:966-967 reduces loss. Also single-profile narrowing ignores actual pressure presence.
Fix: in `agronomy.ts#createAgronomySystem` pass explicit active guilds with pressure>0 (e.g. components above actionThreshold for target guild) or `[ ]` when none; in `beneficials.ts#cropRelevantBeneficialSuppression` treat `activePestIds=[]` as 1 (already via narrowed.length==0 at :329 — caller must pass [] not undefined).
Regression +: soybean aphid pressure>threshold, lady_beetle active → fieldPestQuality loss reduced by ×0.65 vs no-release control (same seed/day).
Regression −: crop out of susceptible stage / no pest pressure → factor exactly 1, quality bit-identical to no-release.

## L-61-2 (Low, still open) Greenhouse beneficial counter never decays
Evidence: greenhouse-climate.ts:535-552 increments to cap 6; `advanceGreenhouseNight:387` spreads climate without touching beneficialReleases; `greenhouseDiseaseFactor:217` gives min(.5,counter×.15) forever when humidity>78; year rollover/spray do not reset. After 6, releaseGreenhouseBeneficials permanently RECORD_CAP_EXCEEDED.
Fix: store dated greenhouse releases (reuse field.beneficials seam) or decay counter in advanceGreenhouseNight by persistence windows; reset/expire on spray completion in crop-operations.ts#applySprayWorkOrder (also clear counter there).
Regression +: greenhouse release → diseaseFactor reduced within humidity>78 window.
Regression −: after persistence/year+1/spray → counter contribution 0, new release accepted.

## N61-1 (Low) Predatory mite targets a fungal disease
Evidence: beneficials.ts:49-56 target gray_leaf_spot; pests.ts:377 kind=disease.
Fix: retarget to an insect profile (add mite-prey PEST_PROFILE) or remove/relabel profile; sync provisional register.
Regression +: mite release on corn with gray_leaf_spot-only settled profile → factor 1 (no disease credit).
Regression −: mite on its true prey profile → suppression applies.

## N61-2 (Medium) Field release accepted on empty field (crop gate skipped)
Evidence: beneficials.ts:133-136 gate only if cropId defined.
Fix: in field-work.ts release_beneficials handler (and/or releaseBeneficials) refuse NO_ACTIVE_CROP when cropStand undefined (mirror greenhouse.ts:131), or require explicit cropId option validated by beneficialTargetsCrop.
Regression +: planted soybean + lady_beetle → OK, charged.
Regression −: fallow field → refusal, ledger/cash unchanged.

## N61-3 (Medium) Greenhouse release: pays-then-discovers missing seam; duplicate/defaulting bypass
Evidence: greenhouse.ts:164-184 pays first, then releaseGreenhouseBeneficials may fail NOT_FOUND; no same-day duplicate check (field has one at field-work.ts:1619); omitted id defaults lady_beetle (:147).
Fix: pre-check `greenhouseFor(state,fieldId)` and cropStand before releaseBeneficials, return PREREQUISITE/enablingTool manage_greenhouse action=enable; add same-day duplicate check shared with field handler; require explicit beneficialId (VALIDATION_ERROR if empty).
Regression +: enabled greenhouse + explicit lacewing → paid, counter+1 (or dated record), field record created.
Regression −: no climate seam → PRECONDITION/PREREQUISITE, cash/ledger/inventory bit-identical; second same-day same beneficial → DUPLICATE_RELEASE.

## N61-4 (Low) Field handler drops expired release history on each new release
Evidence: beneficials.ts:189 stores `[...active, release]`.
Fix: retain bounded history (e.g. last N incl. expired, invariant already caps active) or document as intentional pruning.
Regression +: two seasons releases → second-season release accepted (active cap resets).
Regression −: >6 active same window → RECORD_CAP_EXCEEDED before ledger write.

## N61-5 (Low) Dead REI helper
Evidence: crop-interventions.ts#reiEntryOutcome:435 — grep src/: definition only, no production caller (activation uses reiEntryBlocked/reiOverrideConsequence in registry-work-order-activation.ts).
Fix: delete helper or wire activation REI branch through it (single consequence authority).
Regression +: REI-active activation without override → SAFETY_BLOCK (existing behavior preserved).
Regression −: supervisor override with logged id → entry allowed with recorded consequence; missing id → refusal.
