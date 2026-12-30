# Stage 8 — Beneficial and wildlife interaction

**Status:** PARTIAL — biological suppression can never target this disease (F-04)

## Claim

`beneficialSuppression` / `cropRelevantBeneficialSuppression` are live in
`agronomy.ts#fieldPestQuality`, but **no** `BENEFICIAL_PROFILES` entry targets
`potato_late_blight`, so for potato late blight the suppression factor is
always 1 and `release_beneficials` refuses on potato. `wildlifeFieldFactor` is
live for potato (vole/rabbit hosts) and composes with the pest channel but does
not consume blight pressure.

## Evidence matrix

| Gate | Anchor | Finding | Class |
|---|---|---|---|
| Beneficial targets | `beneficials.ts:21` `BENEFICIAL_PROFILES` | Targets: `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` only — all insects; **none** names `potato_late_blight` | source-verified |
| Release gate | `beneficials.ts:448` `beneficialTargetsCrop`; used in `releaseBeneficials` (`beneficials.ts:143`) | For potato, `cropRelevantPestIds('potato')` = `[potato_late_blight, potato_pvy, potato_blackleg]`; the intersection with any beneficial target is empty → `INCOMPATIBLE_BENEFICIAL` before any charge | source-verified |
| Live suppression path | `beneficials.ts:464` `cropRelevantBeneficialSuppression`; `agronomy.ts` `fieldPestSuppression` → `fieldPestQuality` | Runs for potato, but returns exactly 1 with no targetable release | source-verified |
| Shared floor | `beneficials.ts:63` `MIN_SUPPRESSION = 0.4` | Shared floor for `beneficialSuppression` and `beneficialFieldFactor` | source-verified |
| Advisory helper | `beneficials.ts:413` `beneficialFieldFactor` | Caller is `scout_field` advice, not settlement; correct | source-verified |
| Wildlife hosts | `wildlife.ts:32` `WILDLIFE_PROFILES`: `vole` and `rabbit` list `potato` | `wildlifeFieldFactor` (with `wildlife` stream, seeded per field/day) multiplies pest quality on potato; independent of blight pressure but same `fieldPestQuality` product | source-verified |
| No blight coupling | `agronomy.ts` `fieldPestQuality`: `withDisease(withWildlife(withBeneficials(...)))` | Wildlife factor is applied outside the disease divisor, so it is multiplicative with the blight channel only at the quality-product level | source-verified |

## Finding

**F-04 (Medium):** the observation/alert "next enabling tool" language and the
`beneficials.ts` surface imply a biological option, but none exists for this
disease. Either add a biofungicide profile targeting `potato_late_blight`
(efficacy band provisional) or make the late-blight alert text name only
`spray_field`.
