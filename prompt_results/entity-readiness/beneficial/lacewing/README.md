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
| 2 | Release action and cap | Fully functional | `releaseBeneficials`: field/product/crop validation, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` active, optional `beneficial:lacewing` lot consumed once, cash charge, `crop_protection`/`cash` posting |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` -> `beneficialFieldFactor` -> `cropRelevantBeneficialSuppression` -> `agronomy.ts` -> field pest quality; floor `MIN_SUPPRESSION = 0.4` |
| 4 | Pest interaction | Fully functional | both target pest ids are gated by `beneficialTargetsCrop` |
| 5 | Expiry and repeatability | Fully functional | `untilDay = min(365, day + 35)`, year-scoped (winter kill), strongest-release floor |
| 6 | Observation and alerts | Fully functional | active releases, targets, days remaining and suppression are disclosed |
| 7 | Failure modes | Fully functional | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS` |
| 8 | Profit and invariants | Not established | 2,200c/acre vs saved aphid/rootworm yield needs a run |

## Findings

No material finding. Note LW-N1: with multiple active beneficials, suppression uses the **strongest** release, not a sum, so stacking lady beetles and lacewings does not compound - this is the documented design but should be visible to the agent.

Method: [verification.md](verification.md).
