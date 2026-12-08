# Chore-capacity-bypass farmer — audit

Testing prompt: `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`.
Output dir: `prompt_results/testing-readiness/chore-capacity-bypass-farmer/`.

## Verdict

**Fully functional** for the tested tactic. Chores are bounded to
chore-kind operations that never apply a scheduler field effect, standing-duty
hours are subtracted from the schedulable crew budget, and over-limit
delegated spend is refused with `APPROVAL_REQUIRED`. One Low finding records a
legacy capacity helper that disagrees with the live path.

- Technical result: no bypass of scheduler capacity or spend authority found.
- Economic result: a delegate cannot post an over-limit purchase, and duties
  consume real crew hours.

## Enhancement pass

Original verdict -> enhanced verdict: **Fully functional -> Fully functional**
(unchanged after re-verification against current source).

Counts: confirmed 1, corrected 0, invalidated 0, new 0. F1 (Low) is confirmed;
its fix was improved because the helper is exported public API and the proposed
one-line delegation does not match its signature. See `findings-and-fixes.md`
and `verification.md`.

## Index

| Document | Covers |
| --- | --- |
| `stage-chore-and-duty.md` | `planChore`, `applyChoreEffect`, duty hours, `schedulableCrewSlots` |
| `stage-spend-authority.md` | `setSpendLimit`, `withinSpendAuthority`, `delegateWorkOrder` |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 0 · Low: 1.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified` (file:line) plus the committed design docs.
