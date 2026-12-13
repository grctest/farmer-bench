# Parasitic wasp release (`parasitic_wasp`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-03-parasitic-wasp.md`
Target: `prompt_results/entity-readiness/beneficial/parasitic-wasp/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

The `parasitic_wasp` release is technically supported end to end in source: profile `{ corn_rootworm }`, 0.40 efficacy, 2,600c/acre, 25 days; a purchasable `beneficial:parasitic_wasp` lot exists (`bee_supply.json` 96-109), contradicting the prompt's "no catalog row" caveat; `release_beneficials` charges, caps and records; suppression flows through `beneficialSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestSuppression` -> `fieldPestQuality`; invariants and observation cover the record. The Medium settlement-conditionality defect (PW-01) keeps it from fully functional. Economic viability is **not established**; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional | [stage-1-identity-and-profile.md](stage-1-identity-and-profile.md) |
| 2 | Release action and cost | Fully functional | [stage-2-release-action-and-cost.md](stage-2-release-action-and-cost.md) |
| 3 | Suppression math and live seam | Fully functional | [stage-3-suppression-math-and-live-seam.md](stage-3-suppression-math-and-live-seam.md) |
| 4 | Pest interaction | Partially functional | [stage-4-pest-interaction.md](stage-4-pest-interaction.md) |
| 5 | Expiry and repeatability | Fully functional | [stage-5-expiry-and-repeatability.md](stage-5-expiry-and-repeatability.md) |
| 6 | Observation and alerts | Fully functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| PW-01 | Medium | Settlement suppression applies only when the settled pest profile is `corn_rootworm`; the release can be paid for and inert while the tool result reports `suppression: 0.6`. |
| PW-02 | Low | 2,600c release price is per acre while the input lot is 2,600c "each"; consuming a lot does not offset the cash charge. |
| PW-03 | Low | `lat.md/precision-agronomy.md` attributes settlement suppression to `beneficialFieldFactor`, which is the scouting helper. |
| PW-04 | Low | The 25-day window is inclusive (`day + 25`), giving 26 active days, and is clamped at day 365. |
| PW-05 | Low | No expiry alert; `daysRemaining` is poll-only and `0` is ambiguous. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
