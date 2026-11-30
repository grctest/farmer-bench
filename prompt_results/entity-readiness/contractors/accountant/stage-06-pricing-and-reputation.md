# Stage 6: Pricing and reputation — Accountant (paid specialist)

**Stage verdict: Fully functional.** Pricing and refund mechanics are source-verified; standing is neutral for accountant.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `status` lists `costCents`, `accuracy`, `bias`, `conflict`, `lagDays`. |
| Registration and availability predicate | Fee is `SPECIALISTS.accountant.costCents`; no fee argument in schema. |
| Handler and validation/normalization | `feeCents = max(1, round(costCents * multiplier))`; accountant multiplier is 1 (`consultation.ts:389-400`). |
| Engine mutation | Accuracy/bias/confidence draw at `:537-559`; no-conflict means no `conflictNoted` flag. |
| Scheduler / Night caller | Quality-graded artifact at `:566-590`. |
| Persisted state + invariants | Fee debited once at request; cancellation refunds accountant fully (`:1312-1348`). |
| Observation / alert / deadline | Fee and refund visible in `status` and cancel result (`tools/registry/consultation.ts:253-273`). |
| Ledger / NAV settlement | Balanced `professional_fees`/`cash` entries; refund reverses them exactly once. |
| Exact source symbols | consultation.ts:389-400,537-590,1312-1348; reputation.ts#reputationBand:96 |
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

ACC-05 (band vocabulary drift only).

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
