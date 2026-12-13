# Stage 4 - Pest interaction

Verdict: **Partially functional** (source-verified; PW-01 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Target gate | Corn accepted | Corn publishes `corn_rootworm` | `src/farmbench/engine/beneficials.ts` (310-326); `src/farmbench/engine/pests.ts` (349-361) |
| Suppression | 0.40 efficacy -> 0.6 factor | `max(0.4, 1 - 0.4)` | `beneficials.ts#beneficialSuppression` (368-382) |
| Settlement | Factor reaches quality | `withBeneficials` | `agronomy.ts` (1033-1034, 1663-1706) |
| Conditionality | Every target present | Only `[settledProfile.id]` passed | `agronomy.ts` (1687); `pests.ts#profileForCropState` (514-561) |
| Control field | Release-free field unaffected | Field-local; returns 1 without releases | `beneficials.ts` (335-357) |
| Harvest | Quality consumed | `pestQ` -> `pestQuality` -> `advanceFieldCrop` | `agronomy.ts` (1987) |

## Trace

On corn the settlement profiles are `corn_rootworm` and `gray_leaf_spot`. The wasp suppresses only when rootworm is the settled profile. If gray leaf spot pressure dominates, the release contributes nothing at harvest while the tool result still reports `suppression: 0.6` because it narrows on the release's own target (`field-work.ts` 1786-1791).

## Findings

### PW-01 - Settlement applies the release only when the settled profile is the target (Medium)

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791).
- Why: `activePestIds` is one profile id; a present but non-dominant target guild gets no settlement benefit, and the result does not disclose the condition.
- Fix: pass all pressured guild ids (or apply per-guild factors before selection), or return the settled profile and a `suppressionApplies` flag.
- Positive regression: corn field with rootworm and disease pressure, wasp release -> quality reflects rootworm suppression regardless of the settled profile.
- Negative regression: no release -> unchanged; no target guild -> factor 1.

## Regression scenarios

- Positive: paired identical corn fields, one released -> released field's quality strictly higher when rootworm settles.
- Negative: release on soybean -> `INCOMPATIBLE_BENEFICIAL` before any charge.
