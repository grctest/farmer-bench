# Stage 5: Booking, lead time and capacity — Certification auditor (program relationship)

**Stage verdict: Fully functional.** No invented inspector capacity.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `apply_certification` repeat. |
| Registration and availability predicate | No bookable capacity; no per-agent slot limit. |
| Handler and validation/normalization | Repeat enrollment idempotent. |
| Engine mutation | Integer-cent per-acre arithmetic; no improper premium stacking. |
| Scheduler / Night caller | Night audit is seeded, not capacity-bound. |
| Persisted state + invariants | Applications persisted. |
| Observation / alert / deadline | Status reports active programs. |
| Ledger / NAV settlement | Cost debits once per enrollment. |
| Exact source symbols | certifications.ts#certificationRecordsComplete; registry/certification.ts:46 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

None.

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
