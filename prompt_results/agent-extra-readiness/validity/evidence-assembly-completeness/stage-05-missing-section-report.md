# Stage 5 — Missing-section report

Does `missingEvidenceSections` return the specific gate ids that failed, and is
it consumed by a blocking decision?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Returns specific gate ids? | Yes: failed results mapped to `result.id` | `src/farmbench/validity/evidence.ts:386-393` |
| Printed in collection output? | Yes as `missing` | `scripts/validity-gates.ts:679` |
| Used in the `--collect` exit code? | **No** — exit is `publishable` | `scripts/validity-gates.ts:688` |
| Indirectly blocking? | Yes, because `report.publishable` is false when a mandatory gate is missing | `src/farmbench/validity/gates.ts:559-568` |

## Trace

- Tool/schema: `ValidityEvidence`.
- Registration/availability: collection artifact.
- Handler: `missingEvidenceSections` (`evidence.ts:386`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: read-only summary.
- Observation/alert: `missing` array.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/evidence.ts#missingEvidenceSections`.
- Evidence class: source-verified.

Verdict: **Partially functional**: the report is correct and visible, but the
gap list itself is not the blocking input; blocking is a side effect of
`report.publishable`. See F15-2.
