# Verification - predatory mite release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: `targetPestIds: ['corn_rootworm']`, 0.25 efficacy, 2,000c/acre, 28 days.
- The prompt's header (read directly from `prompts/plan-prompt/beneficial-04-predatory-mite.md`) names gray_leaf_spot as the target.
- Suppression floor 0.4; shared release/cap/ledger/seam machinery.

## Not verified

- Whether gray_leaf_spot exists as a targetable entity elsewhere in the pest model (it is a disease profile in `PEST_PROFILES`), so the mismatch could be a naming issue rather than a missing capability.
- Any runtime effect or economic outcome (no probe).

## Enhancement pass

Re-verified against current source only; no runtime probe (seed 42, current ruleset, "standard diversified farm", 365-day horizon not re-run).

- Target mismatch (PM-F01): `predatory_mite.targetPestIds` is still `['corn_rootworm']` (`src/farmbench/engine/beneficials.ts:49-56`); `gray_leaf_spot` is a `kind: 'disease'` profile with corn in `cropIds` (`src/farmbench/engine/pests.ts:377-391`); `beneficialTargetsCrop` still intersects the profile targets with `cropRelevantPestIds` (`beneficials.ts:319-326`). The "not verified" item above is now settled: gray_leaf_spot exists and is selectable by crop, so the mismatch is a real target difference, not a naming gap.
- Suppression math and live seam: `Math.max(MIN_SUPPRESSION, 1 - efficacy)` (`beneficials.ts:380-382`, `MIN_SUPPRESSION = 0.4` at `:66`), consumed by `fieldPestSuppression` (`src/farmbench/engine/agronomy.ts:814-832`) and passed into `fieldPestQuality` at harvest settlement (`agronomy.ts:1655-1660`, applied at `:1023-1024`). Confirmed.
- Release action, cap and expiry: `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` (`beneficials.ts:63`), active-window predicate (`:78-101`), cap check (`:152-158`), 28-day window (`:182-188`); invariant re-checks the active cap and release validity (`src/farmbench/engine/state/invariants-extra.ts:440-468`). Confirmed.
- Observation: `activeBeneficialReleaseView` (`beneficials.ts:250-279`) is published by `scout_field` (`src/farmbench/tools/registry/field-work.ts:975`) and by the observation tail (`src/farmbench/engine/observe-alerts.ts:3030`). Confirmed.
- Release cost/lot: NEW-01 derived above from `beneficials.ts:159-202`.
- Prompt caveats checked: BEN-02's "no `beneficial:` product row" is stale - `beneficial:predatory_mite` exists (`src/farmbench/catalog/data/products/bee_supply.json:110-124`); BEN-04 (scout omits active releases) is not reproducible - the view is in the scout result (`field-work.ts:975`).

Queries used (read/grep only): `BENEFICIAL_PROFILES`, `corn_rootworm`, `gray_leaf_spot`, `cropRelevantBeneficialSuppression`, `fieldPestSuppression`, `activeBeneficialReleaseView`, `beneficial:`; direct reads of `beneficials.ts`, `pests.ts:300-440`, `agronomy.ts:780-1170`, `field-work.ts:745-805` and `:1690-1770`, `greenhouse.ts:150-240`, `greenhouse-climate.ts:500-620`, `invariants-extra.ts:415-495`, `lat.md/precision-agronomy.md`.

Evidence-class summary: every material claim in this pass is source-verified; runtime not re-probed. Counts: confirmed 1, corrected 0, invalidated 0, new 1.
