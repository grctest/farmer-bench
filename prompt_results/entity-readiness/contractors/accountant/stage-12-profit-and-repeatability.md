# Stage 12: Profit and repeatability — Accountant (paid specialist)

**Stage verdict: Not verifiable.** Technical repeat is supported by code; economic value across a season is not established.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` in year Y and again in Y+1 with fresh brief/requestKey. |
| Registration and availability predicate | `MAX_CONSULTS_PER_SPECIALIST=6` leaves second-year headroom. |
| Handler and validation/normalization | Second request creates a new id with a fresh 5-day arrival. |
| Engine mutation | Basis-dependent grounding re-derives from current state at second settlement. |
| Scheduler / Night caller | Night caller is per-year and continues across the boundary. |
| Persisted state + invariants | Consultations retained in seam; invariants hold across the boundary. |
| Observation / alert / deadline | No runtime season replay was executed. |
| Ledger / NAV settlement | Each engagement posts its own single fee. |
| Exact source symbols | consultation.ts#MAX_CONSULTS_PER_SPECIALIST:96; #advanceConsultationNight |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PARTIAL | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

ACC-01; runtime not re-probed.

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
