# Findings and fixes - predatory mite

## BEN-M1 - Predatory mite targets a fungal disease (Medium)

- Evidence: `BENEFICIAL_PROFILES.predatory_mite.targetPestIds = ['gray_leaf_spot']`; `src/farmbench/engine/pests.ts` defines `gray_leaf_spot` with `kind: 'disease'` on corn/corn_early (source-verified). Mites are arthropod predators; they do not suppress a fungal pathogen.
- Impact: the profile teaches a wrong biological relationship even though the mechanical suppression works.
- Fix: `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` - retarget `predatory_mite` to an arthropod pest (e.g. a mite or aphid guild) or rename the profile to a microbial biocontrol and update the `bee_supply.json` product row and the provisional register.
- Regression: positive - the retargeted profile suppresses its named guild and the label reads correctly; negative - the old disease target no longer matches.

## BEN-M2 - No paired pest/yield proof (High for evidence)

- Fix: unit test releasing on an infected corn stand and asserting higher pest quality than an identical control; negative case asserts a non-host crop refusal.

## BEN-M3 - Year-boundary window clamp (Low)

- Fix: use `absoluteRunDay` in `isActiveBeneficialRelease`.

## BEN-M4 - Per-acre band vs per-each lot price (Low)

- Fix: `releaseBeneficials` - publish and consume one basis.
