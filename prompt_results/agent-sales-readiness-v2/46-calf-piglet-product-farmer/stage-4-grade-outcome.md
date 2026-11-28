# Stage 4 — Grade outcome

Young-stock lot grade is on the settlement path; the stale v2 claim that `gradeMultiplier` is decoration only is resolved.

**Verified `[SV]`.** `gradeMultiplier` (`engine/market-sale-paths.ts:316-320`) maps a lot grade to a bounded multiplier (GRADE_MULTIPLIERS or `1 - gradeDiscountRate`, clamped 0.25..1.5). `sellLivestockProduct` reads declared/state grade from each lot at `:514-529` into `lotQualityMultiplier`, folds it into `productQualityMultiplier` at `:530-538`, and applies it in the gross calculation at `:980` and the settlement payload at `:1231`. Caller `grade` and `netPriceMultiplier` keys are added to `ignoredCallerArgs` at `:366-388`.

**Product-specific grades `[SV]`.** Honey uses a state-derived apiary multiplier (`:510-511`); eggs use shell quality (`:512-513`, `:585-588`); meat-chicken uses a persisted processing-quality snapshot (`:524-527`) so a post-processing label cannot upgrade a docked carcass.

**Fix.** None. For piglet, grade can only reach cash after the stage-3 mapping fix.
