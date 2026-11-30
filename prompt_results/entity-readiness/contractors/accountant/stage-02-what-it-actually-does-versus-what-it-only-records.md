# Stage 2: What it actually does versus what it only records — Accountant (paid specialist)

**Stage verdict: Partially functional.** The projection is a live gate input; the wider tax deliverable advertised by the prompt is not produced.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=request specialistId=accountant topic=finance` (same schema). |
| Registration and availability predicate | Single provider-visible entry; finance topic gated by `SPECIALIST_TOPICS`. |
| Handler and validation/normalization | Handler binds `requestConsultation` with state clock only; no caller fee/arrival day (`tools/registry/consultation.ts:147-183`). |
| Engine mutation | Night resolution writes a quality-graded `cash_flow_projection` deliverable andVerified lender key when quality >=0.5 (`consultation.ts:566-590,609-629`). |
| Scheduler / Night caller | `finance-system.ts:145`. |
| Persisted state + invariants | Consultation record + `programsState.applications` key; invariants hold. |
| Observation / alert / deadline | Deliverable visible in `status` (`consultation.ts:231`); no dedicated resolved alert for accountant (S-03). |
| Ledger / NAV settlement | Fee debit posts at request; artifact has no second charge; NAV counts the debit. |
| Exact source symbols | consultation.ts#advanceConsultationNight; #ConsultDeliverableKind; finance-credit.ts#resolveProjectionArtifact |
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

ACC-01 (no filing/election artifact); S-03 (no resolved alert).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
