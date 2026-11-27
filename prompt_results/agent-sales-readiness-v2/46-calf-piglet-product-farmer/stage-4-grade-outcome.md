# Stage 4 — Grade outcome

**Question.** Does `gradeMultiplier` change the quote and reach settlement? **Verdict: WORKS — suspected seam false.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:316-320`) maps grade labels through `GRADE_MULTIPLIERS`/`gradeDiscountRate`, clamped `[0.25,1.5]`.
- `[SV]` Live callers: imported at `registry-livestock-sales.ts:90`; used in `honeyQualityMultiplier` (`:204,207`), in `lotQuality` comparison (`:207`) and in `sellLivestockProduct`'s `lotQualityMultiplier` (`:514-529`), where persisted lot grade or state-derived `meatChickenGrade` wins over caller `grade` (`:524-528`).
- `[SV]` `productQualityMultiplier` (`:530-538`) multiplies `baseRevenueCents` (`:975-982`), which becomes `revenueCents` and is posted to cash/receivables (`:1159-1212`). Another live caller is wool valuation (`src/farmbench/engine/animal-enterprises.ts:252`).
- `[SV]` Caller-supplied `grade`, `netPriceMultiplier` and quality marks are listed in `ignoredCallerArgs` (`:366-388`).

No defect. Grade is engine/lot-authoritative and reaches cash.
