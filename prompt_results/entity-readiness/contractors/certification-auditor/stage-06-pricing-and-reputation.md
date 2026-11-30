# Stage 6: Pricing and reputation — Certification auditor (program relationship)

**Stage verdict: Partially functional.** Pricing is state-derived; outlet prerequisite is opaque.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `get_certifications` and certified sale. |
| Registration and availability predicate | Premiums 18/9/8/10/12/6 applied by resolveCertificationSale. |
| Handler and validation/normalization | No caller-supplied premium; per-acre costs debit once. |
| Engine mutation | Audit probabilities 25/35/20/20/10/15 shape seeded risk. |
| Scheduler / Night caller | Night audit draws on published rates (but daily). |
| Persisted state + invariants | Certification + ledger state persisted. |
| Observation / alert / deadline | Status publishes premiums/costs; outlet flag not disclosed (L-3). |
| Ledger / NAV settlement | Standing/reputation cannot override certified price. |
| Exact source symbols | certifications.ts#resolveCertificationSale:899; #certificationAuditFires:477 |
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

L-3; M-1.

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
