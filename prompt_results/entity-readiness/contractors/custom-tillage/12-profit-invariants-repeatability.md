# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable.** No fixed-seed 365-day run was authorized, so neither a terminal state nor profitability can be established. Source analysis can still bound the economics and prove guard-path shape.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 12.1 | The pool is seeded with `yearIndex`, so it re-draws each crop year rather than persisting one number | source-verified | `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` L142–163 |
| 12.2 | Standing persists in `state.reputation` and is read on the next booking | source-verified | `src/farmbench/engine/reputation.ts` L196–249; `hire-contractor.ts#contractorContext` L144–153 |
| 12.3 | Quote history is not persisted; each quote is re-derived from seed + week + year + state bookings | source-verified | `contractorWeekQuote` L323–356 |
| 12.4 | Field tillage state persists on `FieldState` (residue, compaction, deep compaction, rooting depth, weed seedbank, phosphorus stratification, tillage stamps, optional seedbed) | source-verified | `src/farmbench/engine/state/field-state.ts` L200; `crop-operations.ts` L2017–2039 |
| 12.5 | Guard paths are specific and non-destructive: peak starvation (`CONTRACTOR_UNAVAILABLE` + next week), no-till (`TILLAGE_SYSTEM_CONFLICT` + tool), wet/frozen (`FIELD_NOT_TRAFFICABLE` + reason), 0% capacity (structured refusal), wrong phase (`PHASE_NOT_ALLOWED`), cancellation (25% + −3) | source-verified | `hire-contractor.ts` L285–332, L558–601, L726–788; `registry.ts` L1071; `dispatcher.ts` L1178–1207; `coop-system.ts` L740–816 |
| 12.6 | A second cycle is structurally possible: bookings settle and are removed; a new booking can be made in a later week/year; the pool re-draws by year | source-verified | `coop-system.ts` L1435–1437; `contractor-capacity.ts` L154–160 |
| 12.7 | A cross-year booking id can collide with an old settled notice and never settle (repeat-cycle hazard) | source-verified (deduction) | `hire-contractor.ts` L615–621; `coop-system.ts` L1154–1155 |

## Source-derived economics (no seed evaluated)

For the opening 40-acre field (`crewDays = 4`):

| Quantity | Value | Basis |
|---|---|---|
| Cost at week 0 (off-peak), base rate | 40 × 2,580–2,740¢ = 103,200–109,600¢ | `contractorRate(2500, 75–86%)` |
| Cost at peak week 5 | 40 × 3,640–6,250¢ = 145,600–250,000¢ | `contractorRate(2500, 0–45%)` |
| Cost at week 8 | 40 × 2,920–3,890¢ = 116,800–155,600¢ | `contractorRate(2500, 39–67%)` |
| NAV soil-quality credit from one pass (compaction 0.20 → ~0.14) | ≈ 40 × 8,000 × 0.012 = 3,840¢ | `scoring.ts` L605, L624–626 |
| Seedbed establishment credit currently earned | 0 | `crop-operations.ts` L1906–1913 (no `till_soil`) |

The one-pass charge is therefore one to two orders of magnitude larger than the priced NAV soil-quality gain. Any justification has to come from crop response (compaction relief, residue, weed seedbank), and the one directly modelled establishment channel (+8% max) is not written by this service. This does not establish that custom tillage is unprofitable; it establishes that NAV alone does not pay for it and that a yield response is the unproven part.

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` (booking and immediate), `cancel_contractor_booking`, `get_contractor_market`/`get_machinery_status`/`get_shared_market` (reads), `set_tillage_system` (plan change).
- **Registration and availability predicate.** `hireContractorToolEntry` (`M/A/E`, `externalLaborAllowed`); reads unconditional.
- **Handler.** `hireContractorToolEntry.tool.invoke`; `cancel_contractor_booking`; `settleDueContractorBookings`.
- **Engine mutation.** Field state (`applyFieldOperationCompletion`), ledger/cash, reputation, scheduled-item add/remove.
- **Scheduler/Night caller.** `runNightDomainPasses` → `settleDueContractorBookings` each Night; observation runs last in the tick order.
- **Persisted state and invariants.** `state.fields`, `state.scheduled`, `state.ledger`, `state.finance`, `state.reputation`, `state.notices`; `assertStateInvariants` runs every validated tick.
- **Observation/alert.** Contractor quote strip, till booking alerts, field state; `allowExternalLabor`.
- **Ledger/NAV.** `contractor_expense`/cash once; live booking carried as an obligation; soil-quality NAV from field state.
- **Exact source symbol.** `contractorPoolCrewDays`, `contractorRate`, `bookContractor`, `applyFieldOperationCompletion`, `settleDueContractorBookings`, `scoreFarmRun`.
- **Evidence class.** source-verified; the 365-day terminal claim is **not runtime-probed** and is therefore not made.

## Repeatability and invariants

- The pool reseeds per year; standing persists; bookings are removed on settlement, so a second cycle is structurally available.
- The 365-day terminal state, bankruptcy path, snapshot durability and score reconciliation cannot be claimed without a run.
- The one repeat-cycle defect found is the booking-id/notice collision (CT-08).

## Findings

No new finding; CT-08 is the repeat-cycle blocker. The economic result is **Not verifiable**, and the technical result is **Partially functional**.
