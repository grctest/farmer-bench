# Lady beetle release (`lady_beetle`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-01-lady-beetle.md`
Target: `prompt_results/entity-readiness/beneficial/lady-beetle/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

Technical support for the `lady_beetle` release is present end to end in source: the profile (0.35 efficacy, 1,800c/acre, 30 days, targeting `soybean_aphid`) is registered and exposed, `release_beneficials` validates and charges a field release from cash, the six-release cap counts active records only, suppression flows through `beneficialSuppression` -> `cropRelevantBeneficialSuppression` -> `fieldPestSuppression` -> `fieldPestQuality` at harvest settlement, and state/invariants/observation cover the release. One settlement-conditionality defect (LB-01) keeps the loop from being fully functional: settlement applies the release only when the single settled pest profile happens to be `soybean_aphid`, while the tool result advertises suppression unconditionally. Economic viability of the 1,800c/acre release is **not established**: no fixed-seed 365-day run was performed, so only source-derived arithmetic is reported.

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
| LB-01 | Medium | Settlement suppression is applied only when the settled pest profile is `soybean_aphid`; the release can be paid for and inert in a mixed-pressure soybean field, while the tool result reports `suppression: 0.65`. |
| LB-02 | Low | The 1,800c release price is per acre while the `beneficial:lady_beetle` input lot is priced 1,800c "each"; consuming a lot does not offset the cash charge, so one acre can pay the band twice. |
| LB-03 | Low | `lat.md/precision-agronomy.md` attributes settlement suppression to `beneficialFieldFactor`; settlement actually uses `fieldPestSuppression`/`cropRelevantBeneficialSuppression`, and `beneficialFieldFactor` is only the scouting read. |
| LB-04 | Low | The release window is inclusive of `untilDay` (`day + 30`), so a "30-day" release is active on 31 days, and it is clamped at day 365 so a late release expires early at the year boundary. |
| LB-05 | Low | Scouting discloses `daysRemaining` but no alert fires when a release is about to expire or has expired; the agent must poll. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and evidence classes: [verification.md](verification.md).
