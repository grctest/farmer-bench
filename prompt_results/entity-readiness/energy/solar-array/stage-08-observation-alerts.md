# Stage 8 — Observation and alerts

## Claim under audit

Verify get_enterprise_status/get_power_status/buildObservation publish the seam.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status`, `get_field_status` |
| Registration + availability predicate | diversification.ts:488; operations.ts:996; observability.ts:441 |
| Handler | tools/registry/diversification.ts:488-563; observe.ts#buildObservation; observe-views.ts:1889 |
| Engine mutation | Read-only observation |
| Scheduler / Night caller | Status includes energySiteStatus with conditionFactor/contractedFloorShare/gridExportShare/settlementDueDay/enablingTool |
| Persisted state + invariants | No mutation |
| Observation / alert | alerts name settle_energy_contracts / sell_power_export |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | diversification.ts:527-562; observe-views.ts:1889; observe-alerts.ts:739 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Condition/capacity/floor/export disclosed | diversification.ts:540-563 | source-verified | PASS |
| 2 | solarMjToday published from weather | diversification.ts:527-539 | source-verified | PASS |
| 3 | Enabling tools named | diversification.ts:538,562 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 8 verdict: observation is complete enough for the agent.
