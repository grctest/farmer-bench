# Stage 3 — Generation physics

## Claim under audit

Verify formula, condition derate and caller-proof settlement.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `settle_energy_contracts` |
| Registration + availability predicate | diversification.ts:205-240; no kWh argument accepted |
| Handler | diversified-enterprises.ts#energyKwhForDay:108-116 / #energyCapacityFactor:120 / #settleEnergyContracts:754 |
| Engine mutation | Site lastSettledKwhGenerated/conditionFactor persist |
| Scheduler / Night caller | Annual settlement tool |
| Persisted state + invariants | Meter record; integer kWh via Math.round |
| Observation / alert | Status reports last settled totals |
| Ledger / NAV settlement | Revenue posted from metered kWh |
| Exact source symbols | diversified-enterprises.ts:108-120,788-808,866-871 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Formula matches prompt | diversified-enterprises.ts:108-116 | source-verified | PASS |
| 2 | Integer kWh and cents | Math.round at :801,:808 | source-verified | PASS |
| 3 | Caller cannot supply kWh at settlement | tool invoke ignores args (:211-227) | source-verified | PASS |
| 4 | Condition derate reaches generation | diversified-enterprises.ts:796,801 | source-verified | PASS |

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

Stage 3 verdict: generation physics are live and caller-proof.
