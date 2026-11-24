# Stage 2 — Conception (conception to weaning, v4)

Heat is now genuinely passed into conception; ration and condition remain absent.

**Works (PARTIAL CW-04).** `conceptionProbability` (`src/farmbench/engine/livestock-ration.ts:411-441`) multiplies semen, heat-detection, tank and `tMaxC` factors. Both live callers now pass observed heat: timed AI via `weatherForRunDay` (`src/farmbench/engine/advanced-reproduction.ts:205-214`) and the `breed` tool (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:382-390`). The v3 "`tMaxC` never passed" claim is obsolete.

**Still broken.** The signature has no ration-quality or condition-score input, and natural service always settles with no seeded roll (`registry-livestock-husbandry.ts:330-334` in the current tree). Deficiency flags are still caller-invented (`registry-livestock-followups.ts:676-687`; CW-11). **Fix.** Add ration/condition inputs, derive heat from an observable oestrus event, and give natural service a seeded probability.
