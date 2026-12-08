# Lacewing release (`lacewing`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-02-lacewing.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

`BENEFICIAL_PROFILES.lacewing = { targetPestIds: ['soybean_aphid','corn_rootworm'], efficacy: 0.3, costCentsPerAcre: 2200, persistenceDays: 35 }` (`src/farmbench/engine/beneficials.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | profile row; per-acre cost consumed at release |
| 2 | Release action and cap | Fully functional | `releaseBeneficials`: field/product/crop validation, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` active, optional `beneficial:lacewing` lot consumed once, cash charge, `crop_protection`/`cash` posting. Lot consumption does not offset the cash charge - see NEW-01 |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` (360) -> `cropRelevantBeneficialSuppression` (335) -> `fieldPestSuppression` -> `fieldPestQuality` at harvest (`agronomy.ts:826`, `1655`); `beneficialFieldFactor` (283) feeds the scouting read (`field-work.ts:772`); floor `MIN_SUPPRESSION = 0.4` (corrected chain: the two helpers are siblings, not a sequence) |
| 4 | Pest interaction | Fully functional | `beneficialTargetsCrop` requires at least one target pest to be relevant to the crop (`beneficials.ts:319-326`): soybean_aphid on soybean, corn_rootworm on corn - not both at once |
| 5 | Expiry and repeatability | Fully functional | `untilDay = min(365, day + 35)`, year-scoped (winter kill), strongest-release floor |
| 6 | Observation and alerts | Fully functional | active releases, targets, days remaining and suppression are disclosed |
| 7 | Failure modes | Fully functional | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`/`DUPLICATE_RELEASE` |
| 8 | Profit and invariants | Not established | 2,200c/acre vs saved aphid/rootworm yield needs a run |

## Findings

No material finding. Note LW-N1: with multiple active beneficials, suppression uses the **strongest** release, not a sum, so stacking lady beetles and lacewings does not compound - this is the documented design but should be visible to the agent. LW-N1 re-verified at `beneficials.ts:360-383` (per-pest strongest efficacy) and `283-303` (all-pest strongest efficacy).

### NEW-01 - Consuming a beneficial input lot does not offset the per-acre release charge (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (159-175, 202, 224-233); catalog rows `src/farmbench/catalog/data/products/bee_supply.json:80-94`; band `src/farmbench/catalog/provisional.ts:846-854`.
- Why: when a matching `beneficial:lacewing` lot exists, the release consumes exactly one unit and still posts the full `acres * costCentsPerAcre` cash charge. The catalog lot is priced at the same band in unit "each" (2,200c), while the release band is documented per acre, so buying the lot and then releasing pays the band twice on one acre and has no inventory gate or discount. The tool result now states `priceBasis: 'per_acre'` and `acres` (`field-work.ts:1751-1752`).
- Fix: either treat a consumed lot as payment for the release (offset the cash charge, keeping the per-acre band as fallback), or drop lot consumption and price the lot in the same per-acre unit as the release. Publish the chosen basis in the tool result.
- Positive regression: one matching lot + 10-acre field -> exactly one pricing authority charges, and the lot is decremented once.
- Negative regression: no lot -> the per-acre cash charge is unchanged; a rejected release still posts no cash and consumes no lot.
- Shared path: the same `releaseBeneficials` serves the greenhouse release (`src/farmbench/tools/registry/greenhouse.ts:192-212`) and the lady-beetle/parasitic-wasp reports carry the same defect; one fix must be tested on all callers.

## Enhancement pass

Re-verified against the current tree (no runtime probe; runtime not re-probed). Counts: 1 confirmed (LW-N1), 1 corrected (stage-3 chain ordering; stage-4 "both pest ids" wording), 0 invalidated, 1 new (NEW-01, Low). The original verdict is unchanged: **Fully functional technically; economic result not established**. The current catalog does contain `beneficial:lacewing` rows (`bee_supply.json:80-94`), contrary to the prompt's post-remediation caveat; the `scout_field` observation does publish active releases (`field-work.ts:975`), so that caveat is also refuted.

Method: [verification.md](verification.md).
