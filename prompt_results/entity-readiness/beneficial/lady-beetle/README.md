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
| 2 | Release action and cap | Fully functional | `RECORD_CAP_EXCEEDED` at 6 active; expired/earlier-year releases do not consume the cap (`isActiveBeneficialRelease`); duplicate same-day release refused with `PRECONDITION_FAILED`/`DUPLICATE_RELEASE` (`field-work.ts:1717-1731`). Lot consumption does not offset the cash charge - see NEW-01 |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` (360) -> `cropRelevantBeneficialSuppression` (335) -> `fieldPestSuppression` -> `fieldPestQuality` at harvest (`agronomy.ts:826`, `1655`); `beneficialFieldFactor` (283) feeds the scouting read (`field-work.ts:772`) (corrected chain: the two helpers are siblings, not a sequence) |
| 4 | Pest interaction | Fully functional | target pest ids gate compatibility; suppression feeds `fieldPestQuality` through agronomy |
| 5 | Expiry and repeatability | Fully functional | `untilDay = min(365, day + persistence)`, year-scoped records, strongest-release floor at 0.4 |
| 6 | Observation and alerts | Fully functional | scouting exposes active releases, targets, days remaining and suppression (beneficials readout) |
| 7 | Failure modes | Fully functional | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`/`DUPLICATE_RELEASE` - all non-destructive |
| 8 | Profit and invariants | Not established | 1,800c/acre vs saved soybean-aphid yield/grade needs a fixed-seed run |

## Findings

No material finding. Low note BB-N1: `untilDay` is clamped to 365, so a release after day 335 expires early at the year boundary - this matches the documented winter-kill rule and is not a defect. BB-N1 re-verified at `beneficials.ts:187`.

### NEW-01 - Consuming a beneficial input lot does not offset the per-acre release charge (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (159-175, 202, 224-233); catalog rows `src/farmbench/catalog/data/products/bee_supply.json:66-79`; band `src/farmbench/catalog/provisional.ts:837-845`.
- Why: when a matching `beneficial:lady_beetle` lot exists, the release consumes exactly one unit and still posts the full `acres * costCentsPerAcre` cash charge. The catalog lot is priced at the same band in unit "each" (1,800c), while the release band is documented per acre, so buying the lot and then releasing pays the band twice on one acre and has no inventory gate or discount. The tool result now states `priceBasis: 'per_acre'` and `acres` (`field-work.ts:1751-1752`).
- Fix: either treat a consumed lot as payment for the release (offset the cash charge, keeping the per-acre band as fallback), or drop lot consumption and price the lot in the same per-acre unit as the release. Publish the chosen basis in the tool result.
- Positive regression: one matching lot + 10-acre field -> exactly one pricing authority charges, and the lot is decremented once.
- Negative regression: no lot -> the per-acre cash charge is unchanged; a rejected release still posts no cash and consumes no lot.
- Shared path: the same `releaseBeneficials` serves the greenhouse release (`src/farmbench/tools/registry/greenhouse.ts:192-212`) and the lacewing/parasitic-wasp reports carry the same defect; one fix must be tested on all callers.

## Enhancement pass

Re-verified against the current tree (no runtime probe; runtime not re-probed). Counts: 1 confirmed (BB-N1), 1 corrected (stage-3 chain ordering), 0 invalidated, 1 new (NEW-01, Low). The original verdict is unchanged: **Fully functional technically; economic result not established**. The catalog does contain `beneficial:lady_beetle` rows (`bee_supply.json:66-79`), so the lot-consumption path is reachable; B-F1 (unstated per-acre basis) is now resolved by `priceBasis`/`acres` in the handler result.

Method: [verification.md](verification.md).
