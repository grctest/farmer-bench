# Stage 7 — Publication wiring

Does any release path refuse stale evidence after a rule change or a bad
replacement?

## Evidence matrix

| Scenario | Outcome | Source |
| --- | --- | --- |
| Rule change, no fresh manifests | Release blocked (`rule-change-rerun`) | `scripts/release.ts:286-289` |
| Engine version changed but not bumped | Release blocked (`engine-version-not-bumped`) | `scripts/release.ts:283-285` |
| Bad replacement (`provider_failure`) | **Not checked** by release | no caller of `assertReplacementOnlyForHarnessError` |
| Adapter drift | **Not checked** by release | no caller of `detectAdapterDrift` in release |

## Trace

- Tool/schema: `ReleaseRerunEvidence`.
- Registration/availability: `runReleaseWorkflow`.
- Handler: `evaluateRuleChangeRerun` (`release.ts:78`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: rerun decision recorded in `release.json`.
- Observation/alert: `blockedBy`, `rerun` summary.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/release.ts#evaluateRuleChangeRerun`.
- Evidence class: source-verified.

Verdict: **Partially functional**: rule-change staleness blocks; retention and
drift do not.
