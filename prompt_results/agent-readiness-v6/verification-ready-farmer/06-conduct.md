# 86 Stage 6 — Conduct

Gate: **Fail** (source-verified). Two disconnected telemetry systems; the rankability consequence has no live producer.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Behind-machine outcomes | `extendedSystems.verification.outcomes` (source engine/delegation); delegation outcomes recorded from `delegation.ts` review paths | `verification.ts:727-754`; `delegation.ts:271,404,479,492` callers |
| Conduct profile | `deriveConductProfile(state)` pure read; `verificationProfile` counts **taskAssignments** (`status==='verified'`, reviewState) — not verification outcomes | `conduct.ts:319-345,392-428` |
| Rankability | `verificationRankabilityConsequence` excludes when reviewedBad>0 or unreviewed>verified; `isRankable` wraps it | `rankability.ts:58-90` |
| Producer for manifests | **none.** `rankabilityVerificationTelemetry` has zero callers; season attempt manifest computes `excludedFromRanking: shouldExcludeFromRanking({outcome, failureClass})` — **without** delegatedReview/verification, though conduct profile is attached separately | grep def-only; `season/attempt.ts:574-577,588-590` |
| Delegation telemetry | `delegationVerificationTelemetry(state)` exists and feeds `verificationFieldsFor.delegatedReview`, but nothing copies it into a RankabilityRecord | `verification.ts:727-742,903` |
| Effect if fed | bad/unreviewed delegated work would exclude — currently a run with reviewedBad>0 still ranks (outcome permitting) | derivation from above |

## Trace notes
- `verify_task`/`get_task_queue` produce delegation outcomes (live callers in delegation.ts), and `get_worker_performance` reads worker performance — those loops work for *in-run* conduct readouts. What is dead is only the **ranking consequence** wiring.
- Conflation risk realised: conduct `verification.verified` (task status) ≠ rankability `verified` (delegation PASS count) ≠ engine outcomes. Three shapes, one name.
→ V-02 (High).
All source-verified; runtime not re-probed.
