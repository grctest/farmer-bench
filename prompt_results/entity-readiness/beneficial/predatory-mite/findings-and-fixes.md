# Findings and fixes - predatory mite release

All findings are **source-verified** (no runtime probe). Severity counts: 0 Critical, 0 High, 1 Medium, 4 Low.

| ID | Severity | Stage | Summary |
|---|---|---|---|
| PM-01 | Medium | 4 | Settlement suppression only when the settled pest profile is `corn_rootworm`; result always advertises suppression |
| PM-02 | Low | 2 | Per-acre release charge ignores a consumed per-each input lot |
| PM-03 | Low | 3 | `lat.md` attributes settlement suppression to `beneficialFieldFactor` |
| PM-04 | Low | 5 | Inclusive window gives 29 active days; year-boundary clamp |
| PM-05 | Low | 6 | No expiry alert; poll-only disclosure |

## PM-01 - Settlement applies the release only when the settled profile is the target

- Severity: Medium. Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1687); `src/farmbench/engine/pests.ts#profileForCropState` (514-561); `src/farmbench/tools/registry/field-work.ts` (1786-1791).
- Why: `fieldPestSuppression(..., [settledProfile.id])` narrows to the one modelled guild; a mite release is inert at harvest when gray leaf spot dominates, while the result reports 0.75.
- Fix: pass all pressured guild ids (or apply per-guild factors before selection); disclose the settled profile and whether suppression applies.
- Positive regression: corn field with rootworm and disease pressure, mite release -> quality reflects rootworm suppression regardless of the settled profile.
- Negative regression: no release -> unchanged quality; no target guild -> no suppression claim.

## PM-02 - Per-acre release band vs per-each input lot

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (172-175, 202); `src/farmbench/catalog/data/products/bee_supply.json` (111-124).
- Why: `acres * 2000c` plus a consumed 2,000c "each" lot; no offset.
- Fix: offset the charge by the lot, or price the lot per acre.
- Positive regression: one lot + 10 acres -> one charge, one decrement.
- Negative regression: no lot -> unchanged charge; rejection consumes nothing.

## PM-03 - `lat.md` attributes settlement suppression to `beneficialFieldFactor`

- Severity: Low. Evidence class: source-verified.
- Where: `lat.md/precision-agronomy.md` (line 65).
- Why: settlement uses `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; the named helper is the scouting read (`field-work.ts` 789).
- Fix: name both symbols with their real callers.
- Positive regression: the doc's claim resolves to a symbol on the settlement path.
- Negative regression: a doc naming a helper with no settlement caller fails the link audit.

## PM-04 - Inclusive window and year-boundary clamp

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts` (78-87, 187).
- Why: `day + 28` inclusive = 29 active days; late releases clamp at 365.
- Fix: `day + persistence - 1`, or document the boundary and clamp.
- Positive regression: release day 100 -> inactive day 129.
- Negative regression: release day 350 -> never active next year.

## PM-05 - No expiry alert

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts` (3447).
- Why: expiry visible only by re-scouting; `daysRemaining: 0` ambiguous.
- Fix: alert at <= 3 days remaining and on expiry.
- Positive regression: one day left -> alert with `release_beneficials`.
- Negative regression: no releases -> no alert.
