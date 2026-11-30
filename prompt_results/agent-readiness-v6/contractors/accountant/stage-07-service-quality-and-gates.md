# Stage 7: Service quality and gates — Accountant (paid specialist)

**Stage verdict: Partially functional.** The draw is genuinely applied to a downstream gate for the projection.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=request`; `status` shows `confidence` and `suggestion`. |
| Registration and availability predicate | Accuracy 0.88 and bias 0.02 are published inputs to the draw. |
| Handler and validation/normalization | `skill = accuracy * briefQuality`; `confidence` clamped 0.3..1; low roll → `seek_second_opinion` (`:544-564`). |
| Engine mutation | Grounding from `taxElectionState` + ledger + inventory sets artifact quality; low quality withholds the lender key (`:569-589`). |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Persisted confidence, suggestion and deliverable. |
| Observation / alert / deadline | `status` exposes quality fields; no resolved alert for accountant (S-03). |
| Ledger / NAV settlement | A poor draw changes the gate by withholding the artifact, not by a label. |
| Exact source symbols | consultation.ts#advanceConsultationNight:537-590; #MIN_PROJECTION_QUALITY:134 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

ACC-01 (election/filing not produced); S-03.

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.
