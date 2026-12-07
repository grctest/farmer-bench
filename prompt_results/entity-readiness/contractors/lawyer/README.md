# Lawyer (`lawyer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-14-lawyer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.lawyer = { label: 'Lawyer', costCents: 30_000, lagDays: 6, accuracy: 0.84, bias: 0.03, conflict: false }` (`src/farmbench/engine/consultation.ts`) - the longest lag and highest fee, matching the prompt.

Contract review is a real deliverable kind: `CONTRACT_REVIEW_VERDICTS` and `contractReviewVerdict` (`src/farmbench/engine/consultation.ts:115-139`) bound the lawyer's output to published verdicts.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 30,000c, 6-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.84 / 0.03 / no conflict |
| 4 | Topic scope | Fully functional | legal/contract topics |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules |
| 6 | Contract-review outcome | Fully functional | verdict enum + `contractReviewVerdict` |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` |
| 8 | Profit/invariants | Not established | 30,000c vs avoided contract loss needs a run |

## Findings

No material finding.
Method: [verification.md](verification.md).
