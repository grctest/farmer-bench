# Findings and fixes - lacewing release

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 1 Medium, 5 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| LW-01 | Medium | 4 | Settlement suppression only when the settled pest profile is a target; result always advertises suppression |
| LW-02 | Low | 2 | Per-acre release charge ignores a consumed per-each input lot |
| LW-03 | Low | 3 | `lat.md` attributes settlement suppression to `beneficialFieldFactor` |
| LW-04 | Low | 5 | Inclusive window gives 36 active days; year-boundary clamp |
| LW-05 | Low | 6 | No expiry alert; poll-only disclosure |
| LW-06 | Low | 6 | Release view reports suppression for the first target only |

## LW-01 - Settlement applies the release only when the settled profile is a target

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791).
- Why: `fieldPestSuppression(..., [settledProfile.id])` narrows to the one modelled guild. A corn lacewing release is inert at harvest when gray leaf spot dominates, while the result computes `suppression` from the release's own targets and reports 0.7.
- Fix: pass all pressured guild ids (or apply per-guild factors before selection); alternatively disclose the settled profile and whether suppression applies.
- Positive regression: corn field with rootworm and disease pressure, lacewing release -> quality reflects rootworm suppression regardless of the settled profile.
- Negative regression: no release -> unchanged quality; no target guild -> no suppression claim.

## LW-02 - Per-acre release band vs per-each input lot

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (81-94).
- Why: `acres * 2200c` plus a consumed 2,200c "each" lot; no offset.
- Fix: offset the charge by the lot, or price the lot per acre.
- Positive regression: one lot + 10 acres -> one charge, one decrement.
- Negative regression: no lot -> unchanged charge; rejection consumes nothing.

## LW-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor`

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65).
- Why: settlement uses `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; the named helper is the scouting read (`field-work.ts` 789).
- Fix: name both symbols with their real callers.
- Positive regression: the doc's claim resolves to a symbol on the settlement path.
- Negative regression: a doc naming a helper with no settlement caller fails the link audit.

## LW-04 - Inclusive window and year-boundary clamp

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts` (78-87, 187).
- Why: `day + 35` inclusive = 36 active days; late releases clamp at 365.
- Fix: `day + persistence - 1`, or document the boundary and clamp.
- Positive regression: release day 100 -> inactive day 136.
- Negative regression: release day 340 -> never active next year.

## LW-05 - No expiry alert

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (3447).
- Why: expiry visible only by re-scouting; `daysRemaining: 0` ambiguous.
- Fix: alert at <= 3 days remaining and on expiry.
- Positive regression: one day left -> alert with `release_beneficials`.
- Negative regression: no releases -> no alert.

## LW-06 - Suppression reported for the first target only

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (275).
- Why: the row publishes the whole target list but one factor computed from `targetPestIds[0]`; mixed releases can make it attribute another release's efficacy.
- Fix: publish a per-target suppression map from this release's own efficacy.
- Positive regression: lady-beetle + lacewing -> lacewing row reports 0.7 for its targets, not 0.65.
- Negative regression: unknown profile -> suppression 1, empty targets.
