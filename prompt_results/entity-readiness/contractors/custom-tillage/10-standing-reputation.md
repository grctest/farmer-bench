# Stage 10 — Standing and reputation consequences

**Verdict: Partial.** +2 for an honoured job and −3 for a forfeited booking are applied once per booking event, persisted, and read back on the next booking; the 0/50/100 → 0.8/1.0/1.2 mapping is exact. But the same factor also prices the rate (CT-06), and the immediate path grants +2 on every call with no booking record (CT-17).

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 10.1 | `adjustReputation` is deterministic, clamps 0–100, and persists score, last day/year and reason | source-verified | `src/farmbench/engine/reputation.ts#adjustReputation` L196–249, `#clampScore` L529 |
| 10.2 | Immediate till honour applies +2 with reason `contractor job honoured` | source-verified | `hire-contractor.ts` L1262–1276 |
| 10.3 | Booked till honour applies +2 with reason `contractor booking honoured` | source-verified | `coop-system.ts` L1427–1454 |
| 10.4 | Cancellation/forfeiture applies −3 | source-verified | `coop-system.ts#settleBookingForfeiture` L787–814 |
| 10.5 | The next booking reads the updated score from persisted state | source-verified | `hire-contractor.ts#contractorContext` L144–153; `reputation.ts#getCounterpartyReputation` L136–147 |
| 10.6 | `contractorAllocationFactor` maps 0/50/100 to 0.8/1.0/1.2 | source-verified | `contractor-capacity.ts` L522–527 |
| 10.7 | The score and band are surfaced in observation and market reads | source-verified | `src/farmbench/engine/observe-views.ts` L5809–5811; `src/farmbench/tools/registry/machinery.ts` L1974–1975; `foundation.ts` L1008 |
| 10.8 | The reputation delta is not returned in the hire result data | source-verified | `hire-contractor.ts` L1277–1315 (no delta field) |
| 10.9 | Repeated immediate hires each grant +2 with no booking and no weekly guard; the cheapest repeat is a whole-field hire (40 acres on the opening field) | source-verified | `hire-contractor.ts` L372, L1262–1276 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor`, `cancel_contractor_booking`; reads `get_contractor_market`, `get_machinery_status`, `get_observation`.
- **Registration and availability predicate.** As Stage 1.
- **Handler.** `hireContractorToolEntry`, `cancel_contractor_booking`.
- **Engine mutation.** `state.reputation.counterparties.contractor`.
- **Scheduler/Night caller.** Night settlement applies the honour delta for booked items.
- **Persisted state and invariants.** `CounterpartyReputationState`; read by `contractorContext`.
- **Observation/alert.** `contractorScore`, `contractorBand`, `contractorAllocationFactor`.
- **Ledger/NAV.** None directly.
- **Exact source symbol.** `adjustReputation`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`.
- **Evidence class.** source-verified.

## Findings

- **CT-06 (Medium)** standing prices the rate.
- **CT-17 (Low)** immediate hires farm +2 standing.

## Assessment

The protocol is applied once per booking event and is not double-charged by observation or settlement. The score is persisted and visible, so an agent can plan around a damaged relationship. Two economic side effects remain: the factor leaks into price, and the immediate path lets an agent pay cash for unbounded standing increments.
