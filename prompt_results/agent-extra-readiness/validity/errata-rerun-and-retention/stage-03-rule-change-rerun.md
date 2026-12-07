# Stage 3 — Rule-change rerun

Does `requiresRerunForRuleChange` force fresh runs instead of accepting errata?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Returns true for any changed rule? | Yes (`changedRules.length > 0`) | `src/farmbench/validity/errata.ts:114-118` |
| Release caller | `evaluateRuleChangeRerun` | `scripts/release.ts:78-115` |
| Gated on policy? | Yes: `ERRATA_VERSION_POLICY.requiresRerunForRuleChange && ...` | `scripts/release.ts:82-83` |
| Blocks release? | Yes: `blockedBy = RULE_CHANGE_RERUN_GATE` when not `pass` | `scripts/release.ts:286-289` |
| Freshness rule | Manifest must match current `engineBuildHash` (and committed rules hash if given) | `scripts/release.ts:92-114` |
| Engine build change triggers it? | Yes: `engine_build` is added to `changedRules` | `scripts/release.ts:251-272` |

## Trace

- Tool/schema: `ReleaseRerunEvidence` → `ReleaseRerunDecision`.
- Registration/availability: release workflow.
- Handler: `requiresRerunForRuleChange` (`errata.ts:114`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `fresh`/`stale` manifest split; `pass = fresh.length > 0`.
- Observation/alert: `ReleaseWorkflowResult.rerun` summary.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/release.ts#evaluateRuleChangeRerun`.
- Evidence class: source-verified.

Verdict: **Fully functional**.
