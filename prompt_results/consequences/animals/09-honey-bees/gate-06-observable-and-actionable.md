# Gate 6 — Observable and actionable

Apiary quality, alerts, and sale gates disclose cause, severity, affected ids, deadlines, and enabling recovery in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_apiary_quality` plus `get_herd_status` for the apiary enterprise | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Registration/availability predicate | Read-only quality readout available in all phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Projection helper now called by the bee registry readout (no longer helper-only) | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` |
| Engine mutation | Readout derives siting, forage, bloom, mite, winter-risk, and storage from live state | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` |
| Scheduler/Night caller | Night settlement inputs match the advisory the agent already saw | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` |
| Persisted state | Grade, standing, withdrawal, split readiness, winter risk, drift, and storage published | `src/farmbench/engine/apiary-quality.ts#harvestCapacity`; `src/farmbench/engine/apiary-quality.ts#buyerStanding` |
| Observation/alert | `apiaryAlerts` feeds the observation tail with enabling-tool hints | `src/farmbench/engine/bees.ts#apiaryAlerts`; `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Every material alert names feed, treat, requeen, split, reposition, or clean storage | `src/farmbench/engine/bees.ts#apiaryAlerts` |
| Buyer/disposal gate | `honeyTradeBlocked` enforced at both the apiary tool and `sellLivestockProduct` | `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` |
| Ledger/NAV settlement | `get_nav_breakdown` grounds fee, honey, and disposal consequences before settlement | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` |

Verdict: Pass
Evidence class: source-verified
