# Stage 3 — Generation physics

## Claim under audit

Verify the wind branch, condition derate and absence of caller kWh.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` |
| Registration + availability predicate | diversification.ts:205-240; no kWh argument |
| Handler | diversified-enterprises.ts#settleEnergyContracts:754-876 wind branch :797-800 |
| Engine mutation | lastSettledKwhGenerated/conditionFactor persist |
| Scheduler / Night caller | Annual settlement tool |
| Persisted state + invariants | Meter record; integer kWh |
| Observation / alert | Status reports last totals |
| Ledger / NAV settlement | Revenue from metered kWh |
| Exact source symbols | diversified-enterprises.ts:140-145,781-808; :108-116 (solar-only) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Wind branch uses 8760 × wind multiplier | diversified-enterprises.ts:797-800 | source-verified | PASS |
| 2 | Solar helper not credited for wind | diversified-enterprises.ts:797-800 | source-verified | PASS |
| 3 | Integer kWh/cents | Math.round :801,:808 | source-verified | PASS |
| 4 | Caller cannot supply kWh | diversification.ts:211-227 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 3 verdict: wind generation physics are correct and unit-separated.
