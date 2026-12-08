# Stage 4 — Retention probe

Try to replace a `provider_failure` attempt: does
`assertReplacementOnlyForHarnessError` reject it?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Rejects non-`harness_error`? | Yes, throws | `src/farmbench/validity/retention.ts:79-81` |
| Requires failed attempt? | Yes | `src/farmbench/validity/retention.ts:82-84` |
| Requires same seed? | Only trusts a caller-supplied boolean; the sole caller passes season-id equality, not seed equality (NEW-01) | `src/farmbench/validity/retention.ts:85-87`, `:106-110` |
| Requires `replacementOfRunId` link? | Yes | `src/farmbench/validity/retention.ts:88-90` |
| Requires retained evidence? | Yes | `src/farmbench/validity/retention.ts:91-96` |
| Live callers | `assertReplacementChain` (`retention.ts:99-111`) and tests only |  |
| Caller of `assertReplacementChain` | **None** (no production caller) |  |
| Season manager uses it? | No — `replaceHarnessFailedAttempt` has its own checks | `src/farmbench/season/manager.ts:276-334` |

## Trace

- Tool/schema: `RetainedEvidenceRecord`, `EvidenceIndex`.
- Registration/availability: exported from the validity module.
- Handler: `assertReplacementOnlyForHarnessError` (`retention.ts:74`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: throws on any violation.
- Observation/alert: only test assertions observe it.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError`.
- Evidence class: source-verified.

Verdict: **Not functional** as an enforced loop: the policy exists but nothing in
a report or release path invokes it. See F16-1.
