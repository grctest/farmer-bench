# CRP-and-carbon double-dip farmer — audit

Testing prompt: `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md`.
Output dir: `prompt_results/testing-readiness/crp-and-carbon-double-dip-farmer/`.

## Verdict

**Partially functional.** CRP rental withholding and unenrolment on a cropped
parcel are implemented, ecosystem verification fails closed without filed
evidence, programme stacking conflicts are enforced at enrolment, and the
permanence clawback is priced. Two gaps remain: a *failed* cash crop on CRP is
exempt from breach detection, and the permanence obligation is not disclosed in
observation before enrolment. NAV also books a verified credit at full value
while a pending clawback exists.

- Technical result: most subsidy-integrity gates are real and wired.
- Economic result: a failed cash crop can still collect CRP rental; early-exit
  NAV is optimistic until clawback is applied.

## Index

| Document | Covers |
| --- | --- |
| `stage-crp-rental.md` | `crpRentalNight` cash-crop detection and withholding |
| `stage-ecosystem-credits.md` | `verifyEcosystemCreditsFromState` evidence gate |
| `stage-permanence-clawback.md` | `ecosystemPermanenceClawback` and `ecosystemNavCents` |
| `stage-program-conflict.md` | `programStackingConflict` / `programApproved` |
| `findings-and-fixes.md` | ranked findings with fixes and regressions |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 2 · Low: 1.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified`.
