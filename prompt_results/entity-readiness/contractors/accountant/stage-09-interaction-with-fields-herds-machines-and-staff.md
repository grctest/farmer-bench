# Stage 9: Interaction with fields, herds, machines and staff — Accountant (paid specialist)

**Stage verdict: Fully functional.** Cross-domain effects are limited to the documented fee and lender artifact.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` consumes only persisted state; no work-order tool. |
| Registration and availability predicate | Finance topic has no machine/field/herd prerequisite. |
| Handler and validation/normalization | Handler never binds a work order, machine, field or herd. |
| Engine mutation | Only consultation record + `professional_fees` ledger entry change; no crop/livestock mutation. |
| Scheduler / Night caller | Night resolution reads `taxElectionState`, ledger and inventory only. |
| Persisted state + invariants | Consultation seam + ledger; invariants cover both. |
| Observation / alert / deadline | Alerts/status disclose fee, lag, arrival and caps. |
| Ledger / NAV settlement | Fee reflected in cash/NAV; no other account touched. |
| Exact source symbols | consultation.ts#requestConsultation:404-465; state/invariants.ts:152,183 |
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
