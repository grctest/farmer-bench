# Stage 10 - Standing and reputation consequences

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Pass.** Honouring a baling hire applies +2 once; cancelling or lapsing applies -3 once. The score is persisted on the contractor counterparty, read back by the next booking, and mapped 0/50/100 -> 0.8/1.0/1.2 for allocation. It is surfaced in the observation (`contractorScore`, `contractorBand`, `contractorAllocationFactor`), in `get_contractor_market`, and through the reputation graph. The only standing-related defect is that the adjusted capacity also prices the rate (Stage 5, BAL-10).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor`, `cancel_contractor_booking`, `get_reputation` | orders 72 / 72.5 / community | handlers | - | - | - | reputation block, contractor score | - | `src/farmbench/engine/reputation.ts#COUNTERPARTY` | source-verified |
| Reachable | contractor key | always present or neutral default | - | - | - | `state.reputation.counterparties.contractor` | - | - | `#getCounterpartyReputation` | source-verified |
| Executed | honour | - | +2 at hire or settlement | reputation write | - | persisted score | - | - | `#adjustReputation` | source-verified |
| Executed | cancel/lapse | - | -3 in `settleBookingForfeiture` | reputation write | Night for lapse | persisted score | `CONTRACTOR_BOOKING_FORFEITED` | penalty | `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` | source-verified |
| Effective | next booking | - | reads score | capacity factor 0.8-1.2 | - | - | - | rate effect (BAL-10) | `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | source-verified |
| Observable | - | - | - | - | - | - | `contractorScore`, band, factor | - | `src/farmbench/engine/observe-views.ts` lines 5809-5811 | source-verified |
| Repeatable | - | - | - | clamped 0..100 | - | persists | - | - | `src/farmbench/engine/reputation.ts#REPUTATION_MIN_SCORE` / `#REPUTATION_MAX_SCORE` | source-verified |

## Trace

### 1. Exact deltas

- Honour, immediate: `adjustReputation(state, COUNTERPARTY.contractor, 2, 'contractor job honoured')` (`hire-contractor.ts` lines 1261-1276).
- Honour, booked: same +2 after Night settlement (`coop-system.ts` lines 1427-1454).
- Cancel or lapse: -3 in `settleBookingForfeiture` (`coop-system.ts` lines 785-815).

`adjustReputation` clamps the score to 0..100 and records the day, reason and counters (`reputation.ts` lines 196-249). The neutral default for an unseen counterparty is 50 (`DEFAULT_REPUTATION_SCORE`, lines 64-65; `getCounterpartyReputation`, lines 135-147).

### 2. The published mapping

`contractorAllocationFactor` clamps the score and returns `0.8 + score/250` (`contractor-capacity.ts` lines 517-527): 0 -> 0.8, 50 -> 1.0, 100 -> 1.2 (and clamps above 100 and NaN). `reputationAdjustedContractorCapacityPct` applies it to remaining capacity (`529-547`).

### 3. Read-back on the next booking

`contractorContext` reads `getCounterpartyReputation(state, 'contractor').score` from persisted state (`hire-contractor.ts` lines 142-153); `bookContractor` and every quote builder call it. There is no caller argument for the score, so a tool call cannot assert standing.

### 4. Persistence and surfacing

- Persisted: `ReputationState.counterparties` on `FarmState`; validated by the community invariant family (`invariants-community.ts`).
- Observation: `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts` lines 5809-5811) plus the general `reputation` list (lines 5412-5426).
- Tool readouts: `get_contractor_market` returns `contractorScore` (`machinery.ts` lines 1974-1976); `get_reputation` reads the graph.
- The trusted band starts at `REPUTATION_TRUSTED_MIN_SCORE = 85` (`reputation.ts` lines 89-100).

### 5. Bounds

Repeated honoured baling hires can raise the score to 100 (factor capped at 1.2); repeated cancellations lower it to 0 (factor 0.8). At 0 the farm is still allowed to hire, just with a smaller allocation and - because of BAL-10 - a higher rate. No standing threshold gates baling availability; unlike some buyers there is no contractor blacklist in this path.

## Findings

- None specific to this stage. BAL-10 (Stage 5) records that the allocation factor also moves the price.

## Not re-probed

The deltas and mapping are read from source and pinned by committed tests (CB-02, CB-07), not re-executed.
