# Stage 4 — Spatial and setback interaction

## Claim under audit

Does `recordViolationReputation` (−12 severe / −4 otherwise) follow a compliance breach, and are neighbour spatial flags used where a documented seam requires them?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordViolationReputation:270-293` | source-verified | `hit = severe ? 12 : 4`; reason `violation: <kind>`; writes regulator key + mark |
| `compliance.ts:369-373` | source-verified | late filing calls `recordViolationReputation(next, requirement.id, severe)` |
| `compliance.ts:489` | source-verified | audit finding calls it with `'application_records', true` |
| `compliance-night.ts:119` | source-verified | inspection calls it with `'inspection', caught>1` |
| `catalog/data/community/neighbours.json` | source-verified | spatial fields exist for neighbour/water seams, not regulator |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | compliance event | compliance tools | regulator score −4/−12 + mark | `sweepComplianceFilings`/Night | `state.reputation.regulator`, `violationMarks` | `COMPLIANCE_PENALTY` notice | later sale reads score via compliance factor | `reputation.ts:270-293` | source-verified |

No regulator spatial seam is documented; neighbour `distance_km`/`bearing`/`sensitive_crop`/`water_body` flags belong to the drift/setback seams and are out of this counterparty's scope. A later sale consumes the updated score through `buyer-standing.ts#regulatorComplianceFactor`. The same-day suppression that should bound repeated breaches is the open R-01 defect, not a spatial gap.

## Verdict

**Partially functional (source)** — the hit is real and read back; the suppression seam is dead (R-01). Runtime not re-probed.

## Regression scenarios

Positive: a severe breach posts −12 and the next buyer quote is lower. Negative: a repeated same-day breach posts a second hit; test must fail after R-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
