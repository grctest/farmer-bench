# Stage 3 — Suppression math and live seam (`lady_beetle`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| beneficialSuppression defined in beneficials.ts | beneficials.ts#beneficialSuppression (line 345) | source-verified | pass |
| cropRelevantBeneficialSuppression → fieldPestSuppression → fieldPestQuality | agronomy.ts lines 441-453, 1166 | source-verified | pass |
| floor = Math.max(0.4, 1 - efficacy) | beneficials.ts#beneficialSuppression | source-verified | pass |
| stale read-only-helper claim refuted | field-work.ts:463 scouting preview + settlement path | source-verified | pass |

## Complete trace

- **Math:** `beneficialSuppression(field, pestId, clock)` takes the strongest active matching efficacy and returns `max(0.4, round((1 - efficacy)*1000)/1000)` → 0.65 for lady beetle. [source-verified]
- **Live seam:** `agronomy.ts#fieldPestSuppression` → `cropRelevantBeneficialSuppression` → `beneficialSuppression`; the agronomy tick passes it as the `beneficialFactor` argument to `fieldPestQuality` at line 1166. [source-verified]
- **Tool view:** `beneficialFieldFactor` with a pestId delegates to the same `beneficialSuppression` and feeds the scouting preview (`field-work.ts:463`) and `activeBeneficialReleaseView`. The old "read-only helper / dead path" claim is resolved. [source-verified]

## Findings on this stage

**B-F4 — [Low] lat.md names the scouting helper as the settlement helper**

**Evidence (source-verified).** `lat.md/precision-agronomy.md#Beneficial insects` (line 55) says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`. Current settlement passes `fieldPestSuppression` → `cropRelevantBeneficialSuppression` at `agronomy.ts:1166`; `beneficialFieldFactor` feeds the tool-side scouting preview (`field-work.ts:463`) and `activeBeneficialReleaseView`. The old "read-only helper / dead live path" claim is resolved; only the named helper in the doc is imprecise.

**Exact fix.** Update the Beneficial insects paragraph to name `cropRelevantBeneficialSuppression` / `fieldPestSuppression` as the settlement path and describe `beneficialFieldFactor` as the scouting/result-view helper.

**Regression — positive.** A doc-to-code link check resolves harvest suppression through fieldPestSuppression.

**Regression — negative.** Removing cropRelevantBeneficialSuppression changes harvest quality; removing beneficialFieldFactor does not.


## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
