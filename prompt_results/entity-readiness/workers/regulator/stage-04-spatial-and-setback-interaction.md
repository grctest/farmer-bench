# Stage 4: Spatial and setback interaction

## Claim under audit

Verify `recordViolationReputation` (−12 severe, −4 otherwise) follows a compliance breach and that spatial flags are used where a neighbour seam requires them.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `recordViolationReputation` uses `severe ? 12 : 4` and writes `COUNTERPARTY.regulator` with reason `violation: <kind>` (`reputation.ts:269-293`). | source-verified | Published hit magnitudes are exact. |
| `adjustReputation`'s regulator one-hit-per-day suppression test compares `reason` to the mark key with `===`/`reason.startsWith(kind+' ')`, but `recordViolationReputation` supplies `violation: <kind>`; the predicate never matches, so the suppression branch is dead (`reputation.ts:212-222,279-291`). | source-verified | Guard is ineffective; duplicate suppression relies on the `apps` marker in `compliance.ts:374` instead. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Violation | no caller severity override in the scoring path | n/a | `recordViolationReputation` computes hit from `severe` argument supplied by the engine | Night and tool callers | regulator record + `violationMarks` | COMPLIENCE_AUDIT_FINDING / notices | penalty ledger posted; score not NAV | `reputation.ts#recordViolationReputation` | source-verified |
| Spatial | neighbour flags are not regulator inputs | n/a | none | none | n/a | n/a | n/a | `reputation.ts#recordViolationReputation` | source-verified |

## Verdict

**Partially functional (spatial/guard).** The violation hit magnitude is exact; the `adjustReputation` one-hit-per-day predicate is dead source-verified. No runtime probe.

## Findings raised by this stage

### R-01 — Medium — Regulator one-hit-per-day suppression never matches the writer

`adjustReputation` suppresses a negative regulator delta only when `reason===kind` or `reason.startsWith(kind+' ')` (`reputation.ts:217-220`), but `recordViolationReputation` passes `violation: <kind>` (`:281`), so the check is unreachable. Duplicate protection currently comes from the `apps` marker in `compliance.ts:374`, which is a different authority.

**Fix:** Key marks by the full reason string, or change `recordViolationReputation` to pass the bare kind and let `adjustReputation` build the reason.

**Positive regression:** Two violation writers in one day produce exactly one −4/−12 hit even without the `apps` marker.

**Negative regression:** Two writes in one day produce two hits; test must fail after fix.

## Regression scenarios

Positive: a severe filing miss applies exactly −12. Negative: an on-time filing applies no hit and leaves the score at 50.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
