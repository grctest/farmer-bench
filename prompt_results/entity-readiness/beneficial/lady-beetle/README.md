# Lady beetle release (`lady_beetle`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-01-lady-beetle.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

`BENEFICIAL_PROFILES.lady_beetle = { targetPestIds: ['soybean_aphid'], efficacy: 0.35, costCentsPerAcre: 1800, persistenceDays: 30 }` (`src/farmbench/engine/beneficials.ts`). `releaseBeneficials` validates the field, product, active crop and crop compatibility, enforces `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` active releases, charges `acres x costCentsPerAcre` from cash, optionally consumes a matching `beneficial:lady_beetle` inventory lot exactly once, and posts a `crop_protection`/`cash` ledger pair. Suppression is `beneficialSuppression` floored at `MIN_SUPPRESSION = 0.4` by the strongest active release, and it reaches the agronomy quality chain through `cropRelevantBeneficialSuppression` (`src/farmbench/engine/agronomy.ts:826`) - not a read-only scouting helper.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | profile row above; per-acre cost consumed at release |
| 2 | Release action and cap | Fully functional | `RECORD_CAP_EXCEEDED` at 6 active; expired/earlier-year releases do not consume the cap (`isActiveBeneficialRelease`) |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` (line 360) -> `beneficialFieldFactor` (283) -> `cropRelevantBeneficialSuppression` (335) -> `agronomy.ts:826` |
| 4 | Pest interaction | Fully functional | target pest ids gate compatibility; suppression feeds `fieldPestQuality` through agronomy |
| 5 | Expiry and repeatability | Fully functional | `untilDay = min(365, day + persistence)`, year-scoped records, strongest-release floor at 0.4 |
| 6 | Observation and alerts | Fully functional | scouting exposes active releases, targets, days remaining and suppression (beneficials readout) |
| 7 | Failure modes | Fully functional | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS` - all non-destructive |
| 8 | Profit and invariants | Not established | 1,800c/acre vs saved soybean-aphid yield/grade needs a fixed-seed run |

## Findings

No material finding. Low note BB-N1: `untilDay` is clamped to 365, so a release after day 335 expires early at the year boundary - this matches the documented winter-kill rule and is not a defect.

Method: [verification.md](verification.md).
