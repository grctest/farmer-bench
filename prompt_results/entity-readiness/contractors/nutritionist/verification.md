# Verification - nutritionist

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.nutritionist` (12,000c, 2 days, 0.82, 0.10, conflict true) at `:52-59`; `SPECIALIST_TOPICS.nutritionist = ['nutrition']` (`:163`); `applyNutritionistAdvice` at line 776; shared caps (`MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6`), `MIN_BRIEF_CHARS = 12`, staleness/duplicate windows, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: `manage_consultation` with the `apply_advice` action (`:240-255`).

## Not verified

- The exact ration delta `applyNutritionistAdvice` produces and whether it is bounded by the same ration authority.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source; no runtime probe. The fixed setup if runtime were probed would be seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days; runtime was not re-probed.

- Re-verified: the apply path writes only from persisted reply data and backed inventory lots (`consultation.ts:842-950`), so components and feed value are not caller-controlled; the copper gate calls `assessCopperRisk` before any write (`:864-890`).
- Re-verified: the conflict gate is mandatory for the nutritionist because `SPECIALISTS.nutritionist.conflict === true`; `applyNutritionistAdvice` returns `SECOND_OPINION_REQUIRED` until `resolveSecondOpinion` clears the reply (`:813-826`, `:1007-1103`).
- Corrected: stage 6 - the reply is not merely "applied"; application is second-opinion-gated and copper-gated, and expiry is not enforced on apply.
- New: NEW-01 (expired reply can still be applied) and NEW-02 (target herd not bound to the brief).
- Queries used: grep `nutritionist|union_rep`, `applyNutritionistAdvice|assessCopperRisk`; reads of `src/farmbench/engine/consultation.ts` (lines 1-260, 260-460, 460-800, 800-1140, 1140-1616), `src/farmbench/tools/registry/consultation.ts`, `lat.md/information-programs.md#Professional consultations` and `lat.md/livestock-systems.md#Nutrition and growth`.
- Evidence classes: every enhancement claim is source-verified; none is runtime-probed.
