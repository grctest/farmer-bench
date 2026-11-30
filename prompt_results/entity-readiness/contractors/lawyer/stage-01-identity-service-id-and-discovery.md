# Stage 1: Identity, service ID and discovery — Lawyer (paid specialist)

**Stage verdict: Fully functional.** Identity fields match the prompt exactly.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation` request/status/cancel; schema admits specialistId/topic/brief/requestKey. |
| Registration and availability predicate | One `observe` entry, phase M/A/E; `SPECIALIST_TOPICS.lawyer=[contract]` (`consultation.ts:160`). |
| Handler and validation/normalization | `requestConsultation` validates scope, brief, duplicate and caps. |
| Engine mutation | One `CONSULT-…` record + 30,000c debit; no contract mutation. |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Consultation seam; `assertConsultationState:183`. |
| Observation / alert / deadline | Status publishes fee, lag, topic, accuracy, bias, conflict. |
| Ledger / NAV settlement | Balanced `professional_fees`/`cash` entry once. |
| Exact source symbols | SPECIALISTS; consultationToolEntries; exportToolSchemas |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

S-01.

## Scope note

Lawyer specialist and the consultation → contract-review → sale-gate → ledger path; the full contract/legal code and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open. Post-remediation context: LAW-05 — `consultation.ts#contractReviewBlock` is consumed at `markets.ts` and `market-channels.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
