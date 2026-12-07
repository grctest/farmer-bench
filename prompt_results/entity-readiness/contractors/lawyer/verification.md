# Verification - lawyer

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.lawyer` (30,000c, 6 days, 0.84, 0.03, no conflict); `CONTRACT_REVIEW_VERDICTS` (115) and `contractReviewVerdict` (124); shared caps, brief rules, staleness, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.

## Not verified

- Which verdicts the lawyer can return and whether they bind any contract acceptance gate.
- Any economic outcome (no probe).
