# Stage 10 — Standing and reputation consequences

**Stage verdict: Partially functional.** Persistence and the 0.8/1.0/1.2
mapping are correct, and cancellation's −3 is live. The advertised +2 for
honouring is unreachable for `drill`, so the relationship is one-directional.

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona expects standing 50 → 52 after a
clean drill job and 50 → 47 after a cancellation, and expects the next quote's
capacity factor to follow.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| +2 for honouring | source-verified | `machinery.ts:1391-1406` | present **only** in immediate-use branch, unreachable for drill (CD-02) |
| −3 for cancellation | source-verified | `machinery.ts:1489-1491` | pass |
| `reputationAdjustedContractorCapacityPct` reads updated score next booking | source-verified | `machinery.ts#contractorContext` :121-130 → `contractor-capacity.ts:327-340` → `:385-400` | pass |
| 0/50/100 → 0.8/1.0/1.2 | source-verified | `contractor-capacity.ts:392-398` | `0.8 + score/250` exact |
| Score persisted | source-verified | `reputation.ts#adjustReputation` :119-151, `state.reputation.counterparties` | pass |
| Score surfaced in observation/status | source-verified | `observe-views.ts:2360-2369` reputation records; `get_contractor_market` :877-879 | pass |
| Standing moves are applied once | source-verified | single `adjustReputation` call per immediate job / cancellation; none at Night settlement | CD-02 |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `get_reputation`/`get_contractor_market` expose the contractor score; `hire_contractor`/`cancel_contractor_booking` mutate it. |
| Registration / availability predicate | As stages 1, 4, 7. |
| Handler | `reputation.ts#adjustReputation` :119-151; `machinery.ts:1392-1406`, `:1477-1492`. |
| Engine mutation | `state.reputation.counterparties.contractor` with `score`, `violations`, `lastReason`, update ticks :134-141. |
| Scheduler/Night caller | `settleDueContractorBookings` does not touch reputation (CD-02); Night passes otherwise run via `labor-system.ts:606-611`. |
| Persisted state + invariants | reputation seam; `tick.ts:102-103`. |
| Observation / alert | `observe-views.ts:2360-2369` per-counterparty score/band; `get_contractor_market` `contractorScore` :877-879. |
| Ledger / NAV settlement | reputation changes are non-financial; no ledger leg. |
| Exact source symbols | `reputation.ts#adjustReputation#getCounterpartyReputation#COUNTERPARTY`, `contractor-capacity.ts#reputationAdjustedContractorCapacityPct#contractorAdjustedRemainingPct`, `machinery.ts#contractorContext`, `observe-views.ts#reputation`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable:** pass.
- **Executed:** partial — negative path executes; positive honour path absent for drill.
- **Effective:** partial — capacity factor is real and reads persisted state, but only degrades.
- **Observable/recoverable:** pass for visibility; a damaged relationship is visible and planning around it is possible.
- **Settled/durable:** pass — score survives ticks and year boundaries.
- **Repeatable/economical:** not verifiable.

## Related findings

CD-02 (High).
