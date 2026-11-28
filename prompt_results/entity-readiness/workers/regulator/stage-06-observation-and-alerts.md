# Stage 6 — Observation and alerts

## Claim under audit

Do the status tool and `buildObservation` disclose the regulator's standing band, open obligations and the next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:1030-1042` | source-verified | generic counterparty slice includes `regulator` score/band |
| `observe.ts:2647-2658` | source-verified | `marketReport` slice when rhythm enabled (not regulator-specific) |
| `compliance.ts:354-364` | source-verified | `COMPLIANCE_PENALTY` notice with days late and penalty |
| `compliance.ts:477-488` | source-verified | `COMPLIANCE_AUDIT_FINDING` notice |
| `observe-views.ts:1178-1180` | source-verified | `SAFETY_INSPECTION_DONE` notice surfaced |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `observe`, compliance status tools | observe + compliance domains | read-only | n/a | n/a | generic score/band + penalty notices | n/a | `observe-views.ts:1030-1042`, `compliance.ts:354-364` | source-verified |

There is no slice that names `COUNTERPARTY.regulator` with its band plus outstanding obligation markers and next enabling tool; the agent must correlate notices with the generic counterparty row. This is **R-02 (Low)** — material agent friction, not a hidden standing change (the score is visible).

## Verdict

**Partially functional (source).** Runtime not re-probed.

## Regression scenarios

Positive: a late filing surfaces regulator score, band, penalty and enabling tool in one view. Negative: only a notice and a bare score; test must fail after R-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
