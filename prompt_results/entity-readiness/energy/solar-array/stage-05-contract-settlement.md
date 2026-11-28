# Stage 5 — Contract settlement

## Claim under audit

Verify floor/price constants and once-per-year guard.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` |
| Registration + availability predicate | diversification.ts:205-240, domain markets |
| Handler | diversified-enterprises.ts#settleEnergyContracts:754-876 |
| Engine mutation | Cash/other_income post once; lastSettledYearIndex stamps |
| Scheduler / Night caller | Tool invokes engine with state weather only |
| Persisted state + invariants | lastSettledYearIndex, lastSettledKwhGenerated |
| Observation / alert | Status discloses due day and enabling tool |
| Ledger / NAV settlement | postLedgerEntry cash/other_income once |
| Exact source symbols | diversified-enterprises.ts:765-773,802-818,824-836,853-872; :103,:105 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 40% floor constant | diversified-enterprises.ts:105,810 | source-verified | PASS |
| 2 | 8¢/kWh default | diversified-enterprises.ts:103,807 | source-verified | PASS |
| 3 | ALREADY_SETTLED second call | diversified-enterprises.ts:765-773 | source-verified | PASS |
| 4 | No caller kWh | diversification.ts:211-227 | source-verified | PASS |
| 5 | Floor vs metered branch not counterfactually tested | source-only | source-verified | PARTIAL — no runtime probe |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | GAP | NOT VERIFIED — second-year run not executed |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 5 verdict: annual settlement is live and idempotent in source.
