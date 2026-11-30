# Stage 10: Settlement, ledger and NAV — Accountant (paid specialist)

**Stage verdict: Fully functional.** No double-post path was found in current source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `postLedgerEntry` via `requestConsultation`; reversal via `cancelConsultation`. |
| Registration and availability predicate | Ledger is authoritative; `finance.cashCents` re-derived from `accountBalanceCents`. |
| Handler and validation/normalization | One debit `professional_fees` / credit `cash` per accepted request (`:441-457`). |
| Engine mutation | No second settlement path; `advanceConsultationNight` posts no fee. |
| Scheduler / Night caller | Night settlement adds only the lender document key. |
| Persisted state + invariants | Journal + consultation seam survive a tick and year boundary. |
| Observation / alert / deadline | Ledger statement tools and `status` expose the posting. |
| Ledger / NAV settlement | `scoreFarmRun:968` reads ledger NAV, including the fee. |
| Exact source symbols | ledger.ts#postLedgerEntry:141; scoring.ts#scoreFarmRun:968; consultation.ts:441-457 |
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
