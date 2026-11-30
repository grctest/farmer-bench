# Stage 2: What it actually does versus what it only records — Beekeeper pollination contract

**Stage verdict: Partially functional.** Colony state effect is real; fee timing and risk pricing are the gaps.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_bees action=accept_contract` with offerId/hiveCount/fieldId. |
| Registration and availability predicate | Living-colony and field prerequisites enforced. |
| Handler and validation/normalization | Offer lookup rejects stale/elapsed/unavailable offers. |
| Engine mutation | Specific colony ids reserved and briefed onto field via seams (`:406-466`). |
| Scheduler / Night caller | Night settlement computes delivery and posts fee. |
| Persisted state + invariants | Contract state + colony seams; invariants hold. |
| Observation / alert / deadline | `inspect_contracts` shows contract and settlementDueDay. |
| Ledger / NAV settlement | No fee at acceptance; settlement fee posts once at Night. |
| Exact source symbols | registry-apiary-contracts.ts:316-474; bees.ts:1530-1614 |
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
| Repeatable and economical | PARTIAL | See trace above |

## Findings raised at this stage

H-1; H-2.

## Scope note

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
