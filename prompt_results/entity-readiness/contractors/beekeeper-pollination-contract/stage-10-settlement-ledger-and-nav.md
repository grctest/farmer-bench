# Stage 10: Settlement, ledger and NAV — Beekeeper pollination contract

**Stage verdict: Partially functional.** Settlement posts once at Night with the risk-string gap noted.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | Night settlement in `bees.ts#createApiarySystem`. |
| Registration and availability predicate | Fee posted only for accepted contracts in the window. |
| Handler and validation/normalization | Settlement computes `settlementCents` from price × fulfilled × feeFactor. |
| Engine mutation | Ledger posts `pollinationCostCents`/`pollinationRevenueCents` once (`:1613+`). |
| Scheduler / Night caller | `systems.ts:196` per-tick driver. |
| Persisted state + invariants | Contract status `settled` + journal survive tick/year boundary. |
| Observation / alert / deadline | Settlement note and risk recorded in observation. |
| Ledger / NAV settlement | `scoreFarmRun:968` counts ledger; apiary assets counted by NAV. |
| Exact source symbols | bees.ts:1530-1614; ledger.ts#postLedgerEntry:141; scoring.ts:968 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PARTIAL | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

H-1; H-2.

## Scope note

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
