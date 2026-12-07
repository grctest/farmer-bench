# Predatory mite release (`predatory_mite`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-04-predatory-mite.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

`BENEFICIAL_PROFILES.predatory_mite = { targetPestIds: ['corn_rootworm'], efficacy: 0.25, costCentsPerAcre: 2000, persistenceDays: 28 }` (`src/farmbench/engine/beneficials.ts`). The prompt describes the mite as targeting **gray_leaf_spot**, a fungal leaf disease; the implemented target is **corn_rootworm**, an insect. The release machinery itself (cap 6, cost, lot, ledger, suppression seam at a 0.4 floor) is shared and functional.

- Economic result: **not established.**

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | 0.25 efficacy, 2,000c/acre, 28 days |
| 2 | Release action and cap | Fully functional | 6-active cap, optional lot, cash charge, ledger posting |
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

Method: [verification.md](verification.md).
