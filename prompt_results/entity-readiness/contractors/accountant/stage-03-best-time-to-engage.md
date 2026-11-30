# Stage 3: Best time to engage — Accountant (paid specialist)

**Stage verdict: Partially functional.** Advice delivered inside the day 1-30 review window is what `file_lender_package` reads, but freshness is not surfaced to the agent.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` then wait via Night; `status` exposes `arrivalDay` and `expiresDay`. |
| Registration and availability predicate | Phase `M/A/E`; no extra enabling tool required beyond cash and finance topic. |
| Handler and validation/normalization | Arrival computed from `addInfoDays(clock, lagDays)`; cannot be caller-supplied (`consultation.ts:404-407`). |
| Engine mutation | Advice freshness bounded by `STALE_ADVICE_DAYS=90` (`consultation.ts:100,424`). |
| Scheduler / Night caller | Night resolution occurs on arrival day, not earlier (`:528-534`). |
| Persisted state + invariants | Persisted arrival/expiry stamps on the record. |
| Observation / alert / deadline | `consultEnablingTool` returns `manage_consultation action=status` until resolved; no deadline alert for accountant (S-03). |
| Ledger / NAV settlement | Fee posts at request regardless of filing date; no extra settlement at arrival. |
| Exact source symbols | consultation.ts#requestConsultation#advanceConsultationNight; info-state.ts#addInfoDays |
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

S-03 (no alert naming the post-arrival tool).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
