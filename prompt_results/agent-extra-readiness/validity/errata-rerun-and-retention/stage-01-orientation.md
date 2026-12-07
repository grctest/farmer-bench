# Stage 1 — Orientation

Does the agent see the no-overwrite and rerun policies?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| No overwrite documented? | `overwriteHistoricalEvidence: false` | `src/farmbench/validity/errata.ts:40` |
| Rule change forces rerun? | `requiresRerunForRuleChange: true` | `src/farmbench/validity/errata.ts:41` |
| Correction kinds? | E1–E4 | `src/farmbench/validity/errata.ts:32-42` |
| Documented? | Yes | `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Errata and retention`, `lat.md/season-workflows.md#Reports` |

## Trace

- Tool/schema: `ERRATA_VERSION_POLICY`.
- Registration/availability: exported constant.
- Handler / engine mutation / scheduler: not applicable.
- Persisted state/invariants: policy constant.
- Observation/alert: surfaced in `errataGateEvidence`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/errata.ts#ERRATA_VERSION_POLICY`.
- Evidence class: source-verified.

Verdict: **Fully functional**.
