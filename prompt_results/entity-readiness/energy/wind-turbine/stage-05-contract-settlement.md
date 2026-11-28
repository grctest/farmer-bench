# Stage 5 — Contract settlement

## Claim under audit

Verify constants, guard and caller-proof inputs.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` |
| Registration + availability predicate | diversification.ts:205-240, domain markets |
| Handler | diversified-enterprises.ts#settleEnergyContracts:754-876 |
| Engine mutation | Cash/other_income post once; lastSettledYearIndex |
| Scheduler / Night caller | Tool passes only state-derived weather |
| Persisted state + invariants | lastSettledWindMultiplier (:868) |
| Observation / alert | Status discloses due day + enabling tool |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | diversified-enterprises.ts:765-773,802-818,824-836,868 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 40% floor and 8¢/kWh | diversified-enterprises.ts:105,103,807,810 | source-verified | PASS |
| 2 | ALREADY_SETTLED | diversified-enterprises.ts:765-773 | source-verified | PASS |
| 3 | No caller kWh | diversification.ts:211-227 | source-verified | PASS |
| 4 | Below/above-floor counterfactual | not executed | runtime-probed | NOT VERIFIED |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | GAP | NOT VERIFIED |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 5 verdict: annual settlement is live and idempotent in source.
