# Stage 10 — Standing and reputation consequences

Verdict: **Partially functional** (+2 exists but only on the immediate path; standing absent from the daily observation). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| +2 for honouring | `machinery.ts:1392–1406` (`adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor job honoured')`) | source-verified | pass **immediate only** (`TDI-H2`) |
| −3 for cancellation | `machinery.ts:1476–1492` (`-3`, reason 'contractor booking cancelled') | source-verified | pass |
| Reputation read next booking from persisted state | `machinery.ts#contractorContext` 121–130 (`getCounterpartyReputation(state,'contractor')`), passed into `bookContractor` 1093–1099 and 1194–1200 | source-verified | pass |
| 0/50/100 standing → 0.8/1.0/1.2 capacity factor | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct` 385–400 (`0.8 + score/250`, clamp 0..100) | source-verified | pass |
| Score persisted | `reputation.ts#adjustReputation` 119 writes counterparty seam; `getCounterpartyReputation` reads it | source-verified | pass |
| Score surfaced in `buildObservation`/status | `get_contractor_market` publishes `contractorScore` (`machinery.ts:877–879`); `buildObservation` contractor block (`observe.ts:1503–1513`, `observe-views.ts:2372–2384`) has **no** score/band | source-verified | **partial (`TDI-M2`)** |
| Booked-window honouring raises standing | `coop-system.ts:402–515` has no `adjustReputation` call | source-verified | **fail (`TDI-H2`)** |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market` (`contractorScore`), `get_observation`.
- **Registration / availability predicate:** stages 4/7/9.
- **Handler:** `machinery.ts:1392–1406`, `1476–1492`; `coop-system.ts:402–515`; `reputation.ts#adjustReputation` 119, `#getCounterpartyReputation`.
- **Engine mutation:** counterparty score delta; booking/finance/ledger changes as stages 9/7.
- **Scheduler/Night caller:** cancellation and immediate honour are synchronous; Night settlement at `labor-system.ts:606` mutates ledger/field but not reputation (`TDI-H2`).
- **Persisted state + invariants:** reputation seam on `FarmState`; `assertStateInvariants` not reputation-specific, but score is bounded by `adjustReputation`/`reputationBand`.
- **Observation / alert:** `get_contractor_market` is the only status surface with `contractorScore`; `observe-views.ts:2368` emits `reputationBand(record.score)` for another counterparty context, not the contractor tile block.
- **Ledger / NAV settlement:** reputation has no direct ledger posting; it changes future capacity/rate via `contractorAdjustedRemainingPct` (`contractor-capacity.ts:327–340`).
- **Exact source symbols:** `machinery.ts:121–130, 877–879, 1093–1099, 1194–1200, 1392–1406, 1476–1492`; `coop-system.ts:402–515`; `contractor-capacity.ts:327–340, 385–400`; `reputation.ts:119`; `observe.ts:1503–1513`; `observe-views.ts:2372–2384`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · **Effective partial (`TDI-H2`)** · Observable+recoverable **partial (`TDI-M2`)** · Settled+durable **pass** · Repeatable+economical **partial** (reputation cannot be built through the booked-cycle the persona uses).

Findings: `TDI-H2` (High), `TDI-M2` (Medium).
