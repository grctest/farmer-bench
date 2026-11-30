# Stage 8: Cancellation, penalties and failure modes — Accountant (paid specialist)

**Stage verdict: Fully functional.** Cancellation is non-destructive and refundable for this specialist.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_consultation action=cancel id=…`. |
| Registration and availability predicate | Cancellation allowed only while `suggestion === undefined` (`consultation.ts:1309-1311`). |
| Handler and validation/normalization | `cancelConsultation` deletes the record and posts a balanced refund for accountant (`:1312-1348`). |
| Engine mutation | No state corruption; standing not touched for accountant. |
| Scheduler / Night caller | No Night involvement for a cancelled request. |
| Persisted state + invariants | Record removed from seam; invariants hold. |
| Observation / alert / deadline | Cancel result publishes `refundCents` (`tools/registry/consultation.ts:253-273`). |
| Ledger / NAV settlement | Refund reverses fee once; no phantom debit or minted cash. |
| Exact source symbols | consultation.ts#cancelConsultation:1300-1390 |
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

None for accountant (S-04 applies to other specialists and is out of this entity’s scope).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
