# Lacewing release (`lacewing`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-02-lacewing.md`
Target: `prompt_results/entity-readiness/beneficial/lacewing/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

The `lacewing` release is technically supported end to end in source: profile `{ soybean_aphid, corn_rootworm }`, 0.30 efficacy, 2,200c/acre, 35 days; a purchasable `beneficial:lacewing` lot now exists in `bee_supply.json` (81-94), so the "no catalog row" caveat in the prompt's implementation notes no longer holds; `release_beneficials` charges, caps and records the release; suppression flows through `beneficialSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestSuppression` -> `fieldPestQuality` at settlement; state, invariants and observation cover it. One Medium settlement-conditionality defect (LW-01) and one Low observation defect (LW-06) keep it from fully functional. Economic viability is **not established**: no fixed-seed 365-day run was performed.

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-1-identity-and-profile.md](stage-1-identity-and-profile.md) |
| 2 | Release action and cost | Fully functional | [stage-2-release-action-and-cost.md](stage-2-release-action-and-cost.md) |
| 3 | Suppression math and live seam | Fully functional | [stage-3-suppression-math-and-live-seam.md](stage-3-suppression-math-and-live-seam.md) |
| 4 | Pest interaction | Partially functional | [stage-4-pest-interaction.md](stage-4-pest-interaction.md) |
| 5 | Expiry and repeatability | Fully functional | [stage-5-expiry-and-repeatability.md](stage-5-expiry-and-repeatability.md) |
| 6 | Observation and alerts | Partially functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| LW-01 | Medium | Settlement suppression applies only when the single settled pest profile is one of the release's targets; a paid release can be inert while the tool result reports `suppression: 0.7`. |
| LW-02 | Low | 2,200c release price is per acre while the input lot is 2,200c "each"; consuming a lot does not offset the cash charge. |
| LW-03 | Low | `lat.md/precision-agronomy.md` attributes settlement suppression to `beneficialFieldFactor`, which is the scouting helper. |
| LW-04 | Low | The 35-day window is inclusive (`day + 35`), giving 36 active days, and is clamped at day 365. |
| LW-05 | Low | No expiry alert; `daysRemaining` is poll-only and `0` is ambiguous. |
| LW-06 | Low | `activeBeneficialReleaseView` reports suppression for `targetPestIds[0]` only, so a lacewing row can misstate suppression for the second target (`corn_rootworm` on corn). |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
