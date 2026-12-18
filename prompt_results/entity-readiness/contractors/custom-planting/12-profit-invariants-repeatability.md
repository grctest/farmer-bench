# Stage 12 - Profit, invariants and repeatability

**Gate:** reconcile a fixed-seed 365-day season through quote, booking, penalty or honour, locked cost, seed, stand outcome and NAV; repeat to prove pool reseeding, standing and quote history persist; prove guard paths fail safely (peak starvation, no seed, cold soil, 0% capacity, wrong phase, immediate-use rejection, cancellation); report technical support and economic viability separately.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; **no fixed-seed 365-day run was executed**, so this stage is source-reasoned, not runtime-verified.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 12.1 | The pool is a pure seeded function of service/week/year, so a repeat week reproduces | `contractorPoolCrewDays` draws only on seed, 'contractors', yearIndex/weekIndex and a phase coordinate (`contractor-capacity.ts:142-163`) | source-verified |
| 12.2 | After settlement the booking is removed, so capacity is released for a second cycle | `scheduled: ...filter(id !== item.id)` (`coop-system.ts:1435-1437`); `bookedCrewDaysForWeek` reads live scheduled items (`hire-contractor.ts:113-140`) | source-verified |
| 12.3 | Standing persists across cycles and years | `state.reputation.counterparties` (`reputation.ts:196-249`); no year-rollover reset (`clock.ts:99-131`) | source-verified |
| 12.4 | Quote history is not persisted; it is recomputed deterministically | `contractorWeekQuote` is pure (`contractor-capacity.ts:323-356`); no history field exists in state | source-verified |
| 12.5 | Source-derived cost reconciliation (40-acre field, seed `farmbench` arithmetic) | Off-peak corn-optimum week (~17): booked share `exp(-0.5*((17-6)/3)^2)*(0.55..1) ≈ 0.0007-0.0012`; any positive share lifts the raw rate above 3,200 and the ten-cent ceiling rounds it up, so the quote is 3,210 c/ac → locked cost ≈ 128,400 c ($1,284). Peak week 6: share 0.55-1.0 → rate `ceil(3200*(1+1.5*share²)/10)*10` = 4,660-8,000 c/ac → 186,400-320,000 c ($1,864-$3,200). Forfeiture is 25% of those costs. | source-verified (arithmetic, not a run) |
| 12.6 | NAV arithmetic: the hire is NAV-neutral at settlement but costly overall | At hire, the liability reduces NAV by the locked cost (`scoring.ts:1554-1585`); at settlement cash falls by the same amount and the liability clears, so settlement itself is NAV-neutral. The stand's growing value at planting is ~0 (`growingCropValueCents` scales by GDD progress, `crop-valuation.ts`), and the hire contributes no stand value, so relative to planting without the hire terminal NAV is lower by the contractor fee (plus the seed/owned-machine costs that both paths share). | source-verified (arithmetic/dominance, not a run) |
| 12.7 | Guard paths fail safely | Peak starvation → `CONTRACTOR_UNAVAILABLE`; no seed → `INSUFFICIENT_INVENTORY`; cold soil → `COLD_SEEDBED_ZERO_YIELD` (only at zero quality); 0% capacity → `CONTRACTOR_UNAVAILABLE`; wrong phase → `PHASE_NOT_ALLOWED`; immediate plant → `ENABLING_TOOL_REQUIRED`; cancellation → 25% debit + -3. Each leaves the field/stand unchanged except the booking's own deferral/notice/forfeiture. | source-verified |
| 12.8 | The only 365-day evidence in the repo is generic, not this service | `docs/reference/scripted-year-baseline.json` is the committed scripted-year artifact; its three published seeds are unprofitable (README/validity docs). It does not exercise custom planting, so it neither proves nor disproves this entity. | committed-artifact (context only) |

## Full trace

- **Public tool / action / schema:** the full cycle `get_machinery_status`/`get_contractor_market` → `hire_contractor {service:'plant'}` → `plant_field {bookingId}` → Night settlement or `cancel_contractor_booking`.
- **Registration / availability predicate:** machinery group M/A/E (external labour), field_work `plant_field` `'*'`.
- **Handler:** `hireContractorToolEntry.invoke`; `createPlantingWorkOrder`; `settleDueContractorBookings`; `cancel_contractor_booking`.
- **Engine mutation:** booking; plant order; stand; seed drawdown; ledger; reputation.
- **Scheduler / Night caller:** scheduler dispatch of the plant order; labor Night pass for settlement.
- **Persisted state / invariants:** `scheduled`, `workOrders`, `fields[].cropStand`, inventory, ledger, `reputation`; hub at Night close (`runTick`, `src/farmbench/engine/tick.ts:83-120`).
- **Observation / alert:** contractor block, booking rows, plant alerts.
- **Ledger / NAV settlement:** as stage 9.
- **Exact source symbols:** `contractorPoolCrewDays`, `contractorWeekQuote`, `bookContractor`, `settleDueContractorBookings`, `settleBookingForfeiture`, `scoreFarmRun`, `computeNav`.
- **Evidence class:** source-verified arithmetic; runtime not re-probed.

## Assessment

**Not verifiable (runtime).** A fixed-seed 365-day season cannot be claimed from source alone, and no runtime probe was authorized. What source does establish:

- **Technical support: partial.** Every guard path returns a specific code and leaves the stand intact, and the pool/standing recompute deterministically across cycles. But the core cycle cannot complete without owned planting kit (CP-01), and when it completes the contractor fee is additive to owned-machine cost (CP-02). The written window is shorter in practice than advertised (CP-03), and year-less booking ids can stall or corrupt repeat cycles (CP-04).
- **Economic viability: not established, and dominance is established against it.** The hire changes no production, quality or risk variable of the planting; it reserves capacity the farm could use itself and adds a certain 3,200-8,000 c/acre fee plus a +2 standing benefit that is not valued in NAV. Under the source model, a NAV-maximising agent should not book a plant contractor unless it values standing for future contractor work, and it can never use the service to obtain planting it could not do itself. This is not a seed-profitability claim; it is a structural result.
