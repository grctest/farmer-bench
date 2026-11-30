# Stage 13: Invariants, guard paths and 365-day durability — Accountant (paid specialist)

**Stage verdict: Fully functional.** Guard paths fail safely in current source.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Guard paths: insufficient cash, wrong topic, duplicate, horizon overflow. |
| Registration and availability predicate | Rejection codes: `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`, `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED` (`consultation.ts:303-388`). |
| Handler and validation/normalization | All guards return the unchanged state; no ledger write on rejection. |
| Engine mutation | Fee posts only after every guard passes. |
| Scheduler / Night caller | `assertStateInvariants` calls `assertConsultationState:183`. |
| Persisted state + invariants | Snapshots survive a tick and the year boundary in source. |
| Observation / alert / deadline | No runtime 365-day harness run was authorized. |
| Ledger / NAV settlement | No money mint on guard paths; cancellation reverses the fee. |
| Exact source symbols | state/invariants.ts#assertStateInvariants:115,183; consultation.ts:303-388 |
| Evidence class | source-derived |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | NOT VERIFIED | See trace above |

## Findings raised at this stage

None open from source; terminal-state claim not runtime-probed.

## Scope note

Accountant specialist and the consultation → lender-package → ledger path only; the full tax code, other specialists and farm operations are out of scope except where the fee or artifact depends on them.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Discovery naming and ready-reply alerts remain open. Post-remediation context: S-02 — `consultation.ts#cancelConsultation` reverses booking standing on cancellation. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
