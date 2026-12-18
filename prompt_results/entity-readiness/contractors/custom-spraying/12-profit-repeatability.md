# Stage 12 - Profit, invariants and repeatability

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Not verifiable.** This stage asks for a fixed-seed 365-day reconciliation through quote, booking, penalty or honour, locked cost, the actual spray outcome and NAV, repeated to prove persistence. Without a runtime probe (not authorized) it cannot be established that the season reaches terminal state without harness faults, and the economics are not favorable on inspection. Source-derived reasoning can establish the guard paths and an economic impossibility; it cannot establish a successful terminal run.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| Guard: peak starvation | `bookContractor` refuses at/over capacity with `CONTRACTOR_UNAVAILABLE` (`src/farmbench/engine/contractor-capacity.ts:401-435`) | source-verified | Pass |
| Guard: immediate use | Productless spray refused with `ENABLING_TOOL_REQUIRED` (`hire-contractor.ts:1012-1021`); with a product it is applied (CSP-02) | source-verified | Partial |
| Guard: PHI/pollinator block | Blocks/records through `checkStandardSprayBlocks` and `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:250-500`) | source-verified | Pass |
| Guard: 0% capacity | `CONTRACTOR_UNAVAILABLE`; `contractorRate` throws at 0 (`commercial-helpers.ts:20-22`) | source-verified | Pass |
| Guard: wrong phase | Dispatcher phase gate (`dispatcher.ts:1178-1192`) | source-verified | Pass |
| Guard: cancellation | 25% + -3 (`coop-system.ts:740-816`); committed tests | source-verified / committed-artifact | Pass |
| Pool reseeding persists | Seeded draws are pure functions of seed/service/week/year (`contractor-capacity.ts:142-196`), so every read of a week reproduces it; no history is stored | source-verified | Pass by construction |
| Standing persists | `state.reputation` is hashed state (`reputation.ts:196-249`) | source-verified | Pass |
| Quote history persists | Quotes are stateless projections; only the current week is derived, no history is persisted | source-verified | Not applicable / partial |
| Invariants survive a booking | `assertScheduledItems` (`invariants-extra.ts:755-773`); ledger balance; NAV payable (`scoring.ts:1565-1575`) | source-verified | Pass |
| A full season reaches terminal state without harness faults | Requires a run; none performed | not probed | Not verifiable |
| Economic viability | See analysis below | source-derived | Not established; value proposition inverted |

## Full trace

- **Public tool/action and schema**: the whole loop `get_machinery_status` / `get_contractor_market` -> `hire_contractor` -> `spray_field` -> `cancel_contractor_booking` / Night settlement.
- **Registration and availability**: machinery 43/71.9/72/72.5; field_work 15.
- **Handler**: `hireContractorToolEntry`, `createSprayWorkOrder`, `settleDueContractorBookings`.
- **Engine mutation**: scheduled booking, field spray state, ledger, reputation.
- **Scheduler/Night caller**: `runNightDomainPasses` (`labor-system.ts:520-559`); scheduler dispatch.
- **Persisted state and invariants**: all of the above; one aggregate `FarmState` validated at Night close (`src/farmbench/engine/tick.ts:83-120`, `src/farmbench/engine/facade.ts`).
- **Observation/alert**: contractor block; notices.
- **Ledger/NAV settlement**: settlement and NAV payable.
- **Exact symbols**: `bookContractor`, `settleDueContractorBookings`, `settleBookingForfeiture`, `applySprayWorkOrder`, `scoreFarmRun`.
- **Evidence class**: source-verified; nothing runtime-probed.

## Economic analysis (source-derived, one fixed-seed paper walk)

Let 100 acres at week 16, pool 40 crew-days, NPC booked share 0.8, standing 50:

- Remaining 20% -> rate = 900 × (1 + 1.5 × 0.8²) = 900 × 1.96 = 1,764 -> ceiled to 1,770¢/acre.
- Locked cost = 177,000¢ ($1,770). Crew-days = 10.
- Honour path: pay $1,770, then apply the spray with the farm's own sprayer and operator (fuel, wear, operator hours, product cost on top).
- No-booking path: the same farm spray without the contractor fee.
- Cancel-after-spray: pay 25% = $442.50, save $1,327.50.
- Rigless path: book, queue the spray forever (no machine), forfeit $442.50.
- Immediate path: contractor sprays; at 20% remaining the same $1,770 is charged and the spray runs, but with the gate bypasses of CSP-02.

So the service as specified is dominated for a farm with a rig by simply spraying, dominated by cancelling for a farm that sprays first, and unusable for a farm without a rig. The only economically sensible use is the immediate path - the one the specification rejects. No seed can establish profitability of a service that takes money without delivering crew-days into the field; I therefore report the economic result as **not established and structurally negative**, not as a measured loss.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass with a rig; Fail rigless |
| Executed | Partial |
| Effective | Partial |
| Observable/recoverable | Partial |
| Settled/durable | Pass |
| Repeatable/economical | Fail / not verifiable - repeatability of the pool is fine; the seasonal loop's economics are inverted and no terminal run was probed |

## Assessment

The deterministic scaffolding repeats correctly: the pool is a pure seeded function, standing persists, and settlement is once-only. What cannot be claimed is a successful 365-day custom-spraying cycle: the booked path never puts contractor crew-days in the field, the immediate path bypasses gates, and the cancel-after-use discount is economically dominant. A runtime probe under an authorized fixed seed is the only way to promote any of this from source-reasoned to observed, and none was run.
