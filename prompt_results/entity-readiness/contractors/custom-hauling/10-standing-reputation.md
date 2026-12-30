# 10. Standing and reputation consequences

## Scope

Verify +2 for honouring and −3 for cancellation, `0.8 + standing/250` (0→0.8, 50→1.0, 100→1.2) capacity mapping, persistence and observation/status surfacing.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `COUNTERPARTY.contractor='contractor'`; `getCounterpartyReputation`; `adjustReputation`; `reputationBand` with `REPUTATION_TRUSTED_MIN_SCORE=85`; `contractorAllocationFactor`; `reputationAdjustedContractorCapacityPct`. | `src/farmbench/engine/reputation.ts:16-40,85-100,136-154,196-243`; `contractor-capacity.ts:561-591` | source-verified |
| **Reachable** | Contractor reputation is seeded in `createReputationState(Object.values(COUNTERPARTY))`; read from persisted state in `contractorContext`. | `scenario.ts:805-806`; `hire-contractor.ts:166-184` | source-verified |
| **Executed** | Immediate honour calls `adjustReputation(contractor, +2)`; Night settlement calls `adjustReputation(contractor, +2)`; cancellation calls `adjustReputation(contractor, -3)`. Probe: immediate → 52; Night settlement 50→52; cancellation 50→47. | `hire-contractor.ts:1484-1508`; `coop-system.ts:1559-1586,868-885`; probe `immediateHaul`, `cancellation`, `nightSettlement` | runtime-probed |
| **Effective** | `contractorAllocationFactor` returns `0.8 + score/250` clamped 0..100 score (0→0.8, 50→1.0, 100→1.2); `reputationAdjustedContractorCapacityPct` multiplies remaining capacity and clamps 0..100. The scoring is persisted and used in the next quote. `/contractorMarket`/observation expose the updated score. | `contractor-capacity.ts:561-591`; `observe-views.ts:8514-8517`; probe `bookedHire.observationContractorScore` | source-verified + runtime-probed |
| **Observable & recoverable** | Observation exposes `contractorScore`, `contractorBand`, `contractorAllocationFactor`; booking rows expose `standingOnSettle:2`, `standingOnCancel:-3`; `get_contractor_market` returns `contractorScore`; `get_shared_market` returns `contractorScore`. | `observe-views.ts:8514-8525`; `machinery.ts:2100-2110`; `foundation.ts:1062-1065` | source-verified + runtime-probed |
| **Settled & durable** | Reputation record is persisted on `state.reputation.counterparties.contractor`; `adjustReputation` bounds 0..100 and stamps day/year/reason; survives snapshots because it is part of FarmState. | `reputation.ts:196-243` | source-verified + runtime-probed |
| **Repeatable & economical** | Standing changes affect capacity/queue priority (not the raw charge directly), so quote displays can disagree with charges through F-03; the reputation mechanics themselves are repeatable and bounded. | probe `quoteConsistency`; `contractor-capacity.ts` | runtime-probed + source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| +2 honouring | `CONTRACTOR_BOOKING_SETTLE_STANDING` / immediate `adjustReputation(...,2)` | source-verified + runtime-probed | pass |
| −3 cancellation | `CONTRACTOR_BOOKING_CANCEL_STANDING` | runtime-probed | pass |
| 0.8/1.0/1.2 factor | `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct` | source-verified | pass |
| Persisted state | `adjustReputation`, `state.reputation` | source-verified + runtime-probed | pass |
| Surfaced in observation/status | `buildObservation`, `get_contractor_market`, `get_shared_market` | source-verified + runtime-probed | pass |
| Score → capacity on next quote | `contractorAdjustedRemainingPct` | source-verified + runtime-probed | pass (price display mismatch F-03) |

## Findings

- **F-03 (High)** is a cross-stage issue: standing-affecting adjusted remaining is used in the published quote, while the charge stays on raw remaining. Standing capacity mapping itself is correct.

## Stage verdict

**Fully functional.** Standing changes are persisted, applied once per event, bounded, exposed to the agent, and feed the next capacity calculation; only the quote-vs-charge basis mismatch (F-03) distorts the economic presentation.

