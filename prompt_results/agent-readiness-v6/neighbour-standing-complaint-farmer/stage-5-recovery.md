# Stage 5 - Recovery

Verdict: **Fully functional** as a documented recovery path; its economics are unproven (source-only).

Goal: mitigated drift and timely donations restore standing through the documented path, visible next season.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Mitigation readout | `driftComplaintRisk` accepts a planned buffer (`community.ts:981`, `bufferM`) and `get_drift_risk` reports the hold/proceed verdict | source-verified |
| Complaint response | `respond_to_complaint` tool (`src/farmbench/tools/registry/community.ts:1772`): consumes a complaint notice, charges `max(100, debit*100)` cents, restores `min(12, debit)` standing, emits `COMPLAINT_RESPONDED` | source-verified |
| Donation path | `donate` raises standing and persists `donationStandingPoints` (stage 4) | source-verified |
| Persistence | neighbour standing and reputation records live in farm state and survive the year boundary inside one run; a new attempt starts from the canonical opening, so standing does not carry between attempts (F112-04) | source-verified |
| Observation | `communityAlerts` points at `respond_to_complaint`; `get_community` publishes standing bands | source-visible |
| Economics | mitigation cost is `debit*100` cents against at most 12 standing points; whether that pays under 365 days is not runtime-proven | not established |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - cash is charged and standing restored synchronously.
- Effective: pass - bounded restoration capped at the original debit.
- Observable: pass - result reports cost, debit and restored points.
- Settled/durable: pass - one notice consumed; standing persisted.
- Repeatable/economical: **not established** (no fixed-seed evidence).

Finding: F112-04 (Low). Economics reported separately.
