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

Critical: 0 · High: 1 · Medium: 1 · Low: 1.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified`.
