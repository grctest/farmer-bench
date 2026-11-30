# Stage 9: Interaction with fields, herds, machines and staff — Union representative (paid specialist)

**Stage verdict: Fully functional.** No hidden machine/labour capacity dependency.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `request` reads persisted state; no work order bound. |
| Registration and availability predicate | Labour topic has no machine prerequisite. |
| Handler and validation/normalization | Handler mutates only consultation + ledger. |
| Engine mutation | No crop/livestock effect; payroll gate is downstream. |
| Scheduler / Night caller | Night reads only records. |
| Persisted state + invariants | Consultation seam + ledger. |
| Observation / alert / deadline | Alerts/status disclose fee and expiry. |
| Ledger / NAV settlement | Fee only; no other account. |
| Exact source symbols | consultation.ts:404-465; labor-payroll.ts:51 |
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

Union_rep specialist, its two booking paths and the payroll gate; the full labour system, worker home lives and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Advice has no wage/condition effect and legacy replies never expire. Post-remediation context: H-1 — `consult_union_rep` exports a closed schema (brief/question/requestKey/letterId). Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
