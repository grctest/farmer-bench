# Stage 1: Identity, service ID and discovery — Insurance adjuster (claim relationship)

**Stage verdict: Partially functional.** Missing named person is a discovery gap, not a missing tool.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, non-crop enroll/renew/claim. |
| Registration and availability predicate | Each provider-visible once in `insurance.ts`; phase M/A/E. |
| Handler and validation/normalization | Handlers validate policy/action/event ids. |
| Engine mutation | Policy/claim state derived from engine; no caller indemnity. |
| Scheduler / Night caller | `finance/insurance-night.ts` settles indemnity. |
| Persisted state + invariants | `insurancePolicies`/claim state; invariants cover claims. |
| Observation / alert / deadline | `get_insurance_status` publishes descriptor and deadlines. |
| Ledger / NAV settlement | Premium/indemnity post through `postLedgerEntry`. |
| Exact source symbols | insurance.ts; insurance-engine.ts; observe.ts#get_insurance_status |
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
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

H-1.

## Scope note

Adjuster relationship and claim systems; the full crop-insurance program, premium subsidies and other specialists are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
