# Stage 4: Worst time to engage and lag/window consequences — Accountant (paid specialist)

**Stage verdict: Partially functional.** Horizon arithmetic is source-verified; no runtime probe of a late filing.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` after the review window or near year boundary. |
| Registration and availability predicate | Lag 5 days; `arrival.yearIndex > clock.yearIndex` is rejected (`consultation.ts:408-420`). |
| Handler and validation/normalization | No caller-supplied completion day; `advanceConsultationNight` gates on `now >= arrival` (`:528-534`). |
| Engine mutation | Late reply cannot be backdated; a too-early reply may be stale by filing time. |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Persisted arrival day; no rollback on late paths. |
| Observation / alert / deadline | `VALIDATION_ERROR` with `arrivalYearIndex` reason; observation shows arrival day. |
| Ledger / NAV settlement | Fee posts only on accepted requests; rejected arrival path posts nothing. |
| Exact source symbols | consultation.ts#requestConsultation:404-420; #advanceConsultationNight:528-534 |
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

S-03 (no freshness/expiry alert for accountant).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
