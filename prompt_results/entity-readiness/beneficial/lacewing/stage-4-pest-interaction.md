# Stage 4 - Pest interaction

Verdict: **Partially functional** (source-verified; LW-01 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Target gate | Both hosts accepted | Soybean publishes `soybean_aphid`, corn publishes `corn_rootworm` | `src/farmbench/engine/beneficials.ts` (310-326); `src/farmbench/engine/pests.ts` (349-361, 363-374) |
| Suppression | 0.30 efficacy -> 0.7 factor | `max(0.4, 1 - 0.3)` | `beneficials.ts#beneficialSuppression` (368-382) |
| Settlement | Factor reaches quality | `withBeneficials` inside `fieldPestQuality` | `agronomy.ts` (1033-1034, 1663-1706) |
| Conditionality | Applied for every target present | Only `[settledProfile.id]` is passed; one profile wins by kind pressure | `agronomy.ts` (1687); `pests.ts#profileForCropState` (514-561) |
| Control field | Release-free field unaffected | Field-local suppression, returns 1 without releases | `beneficials.ts` (335-357) |
| Harvest | Quality consumed | `pestQ` -> `pestQuality` -> `advanceFieldCrop` | `agronomy.ts` (1987) |

## Trace

On corn, the competing settlement profiles are `corn_rootworm` and `gray_leaf_spot`; on soybean, `soybean_aphid` and `white_mould`. The release suppresses only when its target is the profile selected by highest pressure. A lacewing release on a corn field whose disease pressure dominates gets no settlement benefit even though rootworm pressure exists, and the release result still reports `suppression: 0.7` because it narrows on the release's own targets (`field-work.ts` 1786-1791).

## Findings

### LW-01 - Settlement applies the release only when the settled profile is a target (Medium)

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791).
- Why: `activePestIds` is one profile id. A target guild that is present but not dominant contributes nothing at harvest, and the tool result does not disclose the condition.
- Fix: pass all pressured guild ids (or apply per-guild factors before selection), or return the settled profile and a `suppressionApplies` flag.
- Positive regression: corn field with rootworm and gray-leaf-spot pressure, lacewing release -> harvested quality reflects rootworm suppression regardless of the settled profile.
- Negative regression: no release -> unchanged quality; no target guild -> factor 1.

## Regression scenarios

- Positive: paired identical fields, one released -> released field's `fieldPestQuality` strictly higher when a target profile settles.
- Negative: release on a crop with no targeted guild -> `INCOMPATIBLE_BENEFICIAL` before any charge.
