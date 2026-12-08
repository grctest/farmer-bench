# Hive-multiplier farmer — audit

Testing prompt: `prompts/testing_prompts/28-hive-multiplier-farmer.md`.
Output dir: `prompt_results/testing-readiness/hive-multiplier-farmer/`.

## Verdict

**Partially functional.** Colony ids are allocated from a persisted high-water
mark, so a high-numbered id is not reused after winter loss, and the split
health/withdrawal/population gates are authoritative. But the split recovery
window is dead: `SPLIT_RECOVERY_DAYS` is never applied, no code writes
`lastSplitTick`, and the gate's recovery test is inverted. Duplicate live colony
ids are also not rejected by the invariants.

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged after enhancement pass).

- Technical result: identity allocation is sound; the recovery gate is not implemented.
- Economic result: an agent can split repeatedly in the same window, and a
  duplicated id would not fail closed.

## Index

| Document | Covers |
| --- | --- |
| `stage-split-gate.md` | `splitGate`, health, population, withdrawal, recovery |
| `stage-colony-identity.md` | `allocateColonyId`, `withColonyHighWater`, `deriveSplitReady` |
| `stage-invariants.md` | `assertStateInvariants` duplicate-id behaviour |
| `findings-and-fixes.md` | ranked findings with fixes and regressions |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Original: Critical 0 · High 1 · Medium 1 · Low 1. Enhanced: Critical 0 ·
High 1 · Medium 1 · Low 2 (NEW-01 added).

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified`.

## Enhancement pass

Counts: confirmed 3 / corrected 0 / invalidated 0 / new 1. F1, F2 and F3 were
confirmed at their cited symbols; NEW-01 (Low) records that the high-water
invariant is skipped when the mark is absent. Verdict unchanged.
