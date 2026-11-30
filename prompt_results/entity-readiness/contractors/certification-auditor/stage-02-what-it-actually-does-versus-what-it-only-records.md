# Stage 2: What it actually does versus what it only records — Certification auditor (program relationship)

**Stage verdict: Fully functional.** A certificate label without a sale gate is not the current design.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `apply_certification`, `log_certification_record`, certified sale. |
| Registration and availability predicate | Active certification required for premium. |
| Handler and validation/normalization | `resolveCertificationSale` consumes persisted certification status. |
| Engine mutation | Enrollment and suspension have downstream sale effects. |
| Scheduler / Night caller | Night audit can suspend for incomplete records. |
| Persisted state + invariants | Certification state persisted. |
| Observation / alert / deadline | Status shows active/suspended and premiums. |
| Ledger / NAV settlement | Premium paid only on eligible certified sale. |
| Exact source symbols | certifications.ts#resolveCertificationSale:899; #suspendCertification |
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

L-3 (outlet flag prerequisite).

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
