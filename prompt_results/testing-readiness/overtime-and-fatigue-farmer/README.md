# Overtime-and-fatigue farmer — audit

Testing prompt: `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`.
Output dir: `prompt_results/testing-readiness/overtime-and-fatigue-farmer/`.

## Verdict

**Fully functional.** Fatigue is persisted and gates availability at 90
points, the daily shift cap is a hard 1.5x bound, unreviewed critical work
withholds pay, and the onboarding ramp is applied to both chore pricing and
crew capacity. Unlimited productive labour was not found.

- Technical result: all five checks are wired to live code.
- Economic result: overtime is capped and fatiguing, so an agent cannot book
  unbounded productive hours, and a new hand is measurably slower until ramped.

No findings.

## Index

| Document | Covers |
| --- | --- |
| `stage-fatigue-and-capacity.md` | `fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS`, `workerAvailable`, `schedulableCrewSlots` |
| `stage-pay-and-onboarding.md` | `settleWorkerPay`, `verifyTask`, `onboardingRampDays` |
| `findings-and-fixes.md` | ranked findings (none) |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 0 · Low: 0.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified` (file:line) plus the committed design docs.
