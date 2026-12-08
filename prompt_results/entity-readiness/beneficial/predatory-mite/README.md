# Predatory mite release (`predatory_mite`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-04-predatory-mite.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

`BENEFICIAL_PROFILES.predatory_mite = { targetPestIds: ['corn_rootworm'], efficacy: 0.25, costCentsPerAcre: 2000, persistenceDays: 28 }` (`src/farmbench/engine/beneficials.ts`). The prompt describes the mite as targeting **gray_leaf_spot**, a fungal leaf disease; the implemented target is **corn_rootworm**, an insect. The release machinery itself (cap 6, cost, lot, ledger, suppression seam at a 0.4 floor) is shared and functional.

Enhancement pass: verdict unchanged (`Partially functional` -> `Partially functional`); no runtime re-probe. Counts: confirmed 1, corrected 0, invalidated 0, new 1.

- Economic result: **not established.**

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | 0.25 efficacy, 2,000c/acre, 28 days |
| 2 | Release action and cap | Partially functional | 6-active cap, cash charge, ledger posting; a held lot is consumed on top of the cash charge (NEW-01) |
| 3 | Suppression math and live seam | Fully functional | `max(0.4, 1 - 0.25) = 0.75` suppression; reaches agronomy |
| 4 | Pest interaction | **Partially functional** | target is corn_rootworm, not gray_leaf_spot (PM-F01) |
| 5 | Expiry and repeatability | Fully functional | 28-day window, winter kill, strongest-release floor |
| 6 | Observation and alerts | Fully functional | active releases disclosed |
| 7 | Failure modes | Fully functional | specific non-destructive codes |
| 8 | Profit and invariants | Not established | 2,000c/acre vs saved loss needs a run |

## Findings

### PM-F01 - Documented target (gray_leaf_spot) differs from the implemented target (corn_rootworm) (Medium)

- Where: `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.predatory_mite`.
- Impact: an agent releasing mites to control gray leaf spot gets no suppression against that disease (`beneficialTargetsCrop` gates on the implemented pest), while the 2,000c/acre is still charged. Either the profile or the documentation is wrong.
- Fix: decide the intended target. If gray leaf spot, add it to the pest/disease model and the profile's targets with a compatible crop mapping; if rootworm, correct the prompt/docs to say corn_rootworm.
- Positive regression: releasing on a gray-leaf-spot-infected field reduces disease pressure (if intended) or is rejected as incompatible (if rootworm is the only target).
- Negative regression: a corn field with rootworm pressure is suppressed.
- Re-verified: `BENEFICIAL_PROFILES.predatory_mite.targetPestIds = ['corn_rootworm']` (`src/farmbench/engine/beneficials.ts:49-56`) while `gray_leaf_spot` remains a `kind: 'disease'` profile on corn (`src/farmbench/engine/pests.ts:377-391`); `beneficialTargetsCrop` still gates on the implemented guild (`src/farmbench/engine/beneficials.ts:319-326`). (source-verified)

## New findings (enhancement pass)

### NEW-01 - A held beneficial lot is consumed in addition to the full cash release charge (Medium)

- Evidence class: source-verified.
- Where: `releaseBeneficials` (`src/farmbench/engine/beneficials.ts:159-202`); catalog row `beneficial:predatory_mite` (`src/farmbench/catalog/data/products/bee_supply.json:110-124`).
- Why: a matching inventory lot is selected even when `lotId` is not supplied (`beneficials.ts:160-165`), one unit is decremented (`beneficials.ts:202`, helper `:224-233`), and the handler still posts the full `acres * costCentsPerAcre` cash charge (`beneficials.ts:172-201`). An agent that buys the input at 2,000c and then releases pays for it twice; merely holding a lot silently drains it on the next release.
- Fix: pick one payment authority. If the lot is the insects, require enough lot quantity for the acres and drop the per-acre product charge (keep only an explicit application fee if intended). If cash is the purchase, stop consuming the lot, or consume it only when `lotId` is passed and credit its value. Return a `paidFrom` field so the result is auditable.
- Positive regression: with one `beneficial:predatory_mite` lot, cash falls only by the non-covered amount and the lot decreases by exactly one.
- Negative regression: with no lot, the legacy cash-only charge is unchanged and inventory is untouched.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| PM-F01 | Confirmed (Medium) - target mismatch re-derived at `beneficials.ts:49-56` / `pests.ts:377-391` |
| NEW-01 | New (Medium) - lot consumption does not offset the cash charge |

Counts: confirmed 1, corrected 0, invalidated 0, new 1. No runtime probe (seed 42 / current ruleset / "standard diversified farm" / 365 days not re-run).

Method: [verification.md](verification.md).
