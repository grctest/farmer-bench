# Stage 11: Standing and reputation — Accountant (paid specialist)

**Stage verdict: Fully functional.** Accountant is correctly standing-neutral; the finding is documentation vocabulary drift.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `status` exposes no standing field for accountant. |
| Registration and availability predicate | Accountant has no branch in booking or settlement delta loops. |
| Handler and validation/normalization | `reputationBand` vocabulary belongs to a separate surface (`reputation.ts:96`). |
| Engine mutation | No reputation mutation from an accountant consult. |
| Scheduler / Night caller | Night settlement only moves standing for vet/agronomist/nutritionist (`:646-667`). |
| Persisted state + invariants | Standing state unchanged for accountant. |
| Observation / alert / deadline | Prompt’s `STRONG/STABLE/WATCH/RESTRICTED` is `lenderStandingBand` (`:993`), not a consult field. |
| Ledger / NAV settlement | No standing-driven economics from a consult. |
| Exact source symbols | consultation.ts:466-498,646-667; reputation.ts#reputationBand:96; lender.ts#lenderStandingBand:993 |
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
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

ACC-05.

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
