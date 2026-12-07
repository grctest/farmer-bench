# Stage 8 — Evidence and settlement

Does stale evidence get rejected and a non-harness replacement blocked, or are
these advisory?

## Evidence matrix

| Scenario | Blocked? | Source |
| --- | --- | --- |
| Stale evidence after rule change | Yes, on release | `scripts/release.ts:286-289` |
| Non-harness replacement at season close | Only `replaceHarnessFailedAttempt`'s own throw if that function is called | `src/farmbench/season/manager.ts:284-291` |
| Non-harness replacement at retention policy check | No production caller | `src/farmbench/validity/retention.ts:74` |
| Drift → separate leaderboard entry | No report/release enforcement | `src/farmbench/validity/bundles.ts:86` |

## Trace

- Tool/schema: `ReleaseRerunDecision`, `RetainedEvidenceRecord`.
- Registration/availability: release workflow; season API.
- Handler: `evaluateRuleChangeRerun`, `replaceHarnessFailedAttempt`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: rerun summary persisted; replacement recorded in attempt list.
- Observation/alert: `blockedBy`; attempt list.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/release.ts#evaluateRuleChangeRerun`.
- Evidence class: source-verified.

Verdict: **Partially functional**: stale-after-rule-change is rejected; a
non-harness replacement is only rejected if the season API function is invoked,
and the retention policy helper is never invoked.
