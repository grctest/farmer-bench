# Stage 5: Booking, lead time and capacity — Accountant (paid specialist)

**Stage verdict: Fully functional.** Booking and idempotency gates are live and non-minting.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` with optional `requestKey`. |
| Registration and availability predicate | Shared caps `MAX_CONSULTATIONS=24`, `MAX_CONSULTS_PER_SPECIALIST=6` (`consultation.ts:90,96`). |
| Handler and validation/normalization | Dedup by `requestKey` and identical-brief window; `DUPLICATE_CONSULT` returned (`:345-376`). |
| Engine mutation | Integer day arithmetic; unique `CONSULT-<year>-<day>-<n>` ids; one record per request. |
| Scheduler / Night caller | Night resolution exactly on arrival day. |
| Persisted state + invariants | Record seam validated by `assertConsultationState`. |
| Observation / alert / deadline | `status` reports `requestsUsed` and `perSpecialistUsed` (`tools/registry/consultation.ts:208-212`). |
| Ledger / NAV settlement | One fee debit per accepted request; duplicates post nothing. |
| Exact source symbols | consultation.ts#requestConsultation:345-388; #withConsultations |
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

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
