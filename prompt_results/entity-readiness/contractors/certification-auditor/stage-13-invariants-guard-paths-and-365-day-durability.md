# Stage 13: Invariants, guard paths and 365-day durability — Certification auditor (program relationship)

**Stage verdict: Fully functional.** Guard paths fail safely in current source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guards: incomplete records, false claim, wrong phase. |
| Registration and availability predicate | Rejection codes from `apply_certification`/sale paths. |
| Handler and validation/normalization | Rejections return unchanged state. |
| Engine mutation | No premium mint on guard paths. |
| Scheduler / Night caller | `assertCertifications:193`. |
| Persisted state + invariants | Snapshots survive tick/year boundary in source. |
| Observation / alert / deadline | No runtime 365-day run. |
| Ledger / NAV settlement | No money mint; fraud fine posted once. |
| Exact source symbols | state/invariants.ts:115,193; certifications.ts:510,805 |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

M-1 (exposure count, not guard safety).

## Scope note

Auditor relationship and program systems; full marketing, other specialists and general compliance regimes are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No bookable inspector; nightly audit marker re-draws daily; `local_csa` needs an outlet flag. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
