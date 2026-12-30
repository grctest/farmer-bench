# Stage 02 — What it actually does versus what it only records

**Verdict: Partially functional (source-verified).**
The `till` hire is a real field operation: it completes through
`applyFieldOperationCompletion` and changes residue, compaction, organic matter,
weed seedbank, phosphorus stratification, failed-stand and lime state. It does
**not** stamp the prepared-seedbed seam (`seedbedPrepared` /
`seedbedQuality`), because the synthetic contractor till order carries no
`till_soil` effect data (F-02).

## Evidence matrix

| Requirement | Public tool / action | Handler / branch | Engine mutation | Persisted state | Observation | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Immediate `till` applies a real field pass | `hire_contractor {service:'till', fieldId}` | `hire-contractor.ts` till branch | builds a complete synthetic order (`machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'`) and calls `applyFieldOperationCompletion(next, syntheticTill, next.clock)` | `state.fields` residue/compaction/soil/weedSeedbank/phosphorusStratification/lastTillage*/plowRequiredNext/failed stand cleared | `data.effect === 'tilled'`; field readout changes | `contractor_expense` debit, `cash` credit, `finance.cashCents` recomputed | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Booked `till` applies the same real field pass at Night | `hire_contractor {service:'till', bookOnly:true, startDay}` → Night | `settleDueContractorBookings` → `contractorBookingFieldEffect` till branch | `applyFieldOperationCompletion(state, contractorBookingWorkOrder(...), clock, seed)` | same field seam; scheduled item removed | `CONTRACTOR_BOOKING_SETTLED` notice | `contractor_expense` debit, `cash` credit once | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` | source-verified |
| Crew-day booking vs locked cost vs durable field state are distinct | booking returns `crewDays`, `lockedCostCents`, `effect` | — | `scheduled` row holds `quantity=crewDays`, `amountCents=lockedCostCents`, `contractorSpec`; immediate path writes `programsState.funds['hire_contractor_crew:…']` | scheduled row / marker / field state | `contractor.bookings` publishes all three | `scheduled` carries cost; settlement posts it | `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek` | source-verified |
| Residue and soil consequences | — | `applyFieldOperationCompletion` till branch | `residueKgHa * residueRetention`; `compaction = min(1, relieved + uplift)`; `withOrganicMatter`; `weedSeedbank * weedMultiplier`; `phosphorusStratification * phosphorusRetention`; `plowRequiredNext` cleared; failed stand removed; lime incorporated | `state.fields[i]` | field status / observation view | `environmentalQualityBreakdown` prices soil and compaction into NAV | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Prepared seedbed stamped | — | only when `effectData?.kind === 'till_soil'` | `seedbedStamp = {seedbedPrepared, seedbedQuality, seedbedYearIndex}` | `state.fields[i].seedbedPrepared` etc. | `seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear` | planting establishment bonus consumes it | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor` | source-verified |
| No cost-without-effect path | — | immediate branch checks refusal, trafficability, integer acres, capacity and cash before any mutation | effect runs before ledger; booking settlement returns unchanged state if no effect | — | — | one ledger posting per successful hire | `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | source-verified |

## Trace

1. **Immediate hire** (`hire_contractor`, no `startDay`/`bookOnly`):
   - The handler resolves `field = state.fields.find(f => f.id === fieldId)`
     (`UNKNOWN_FIELD` when missing).
   - For `service === 'till'` it rejects `no_till`/`strip_till` through
     `tillageSystemForbids(field, 'till')` and rejects untrafficable soil through
     `isTrafficable(field.soil)`.
   - It validates whole integer acres, calls `bookContractor` for the current week
     and checks `state.finance.cashCents >= costCents`.
   - The till branch builds a `complete` synthetic work order and calls
     `applyFieldOperationCompletion(next, syntheticTill, next.clock)`; the handler
     returns `effect: 'tilled'`.
   - The handler then posts one `journal` entry (`contractor_expense` debit,
     `cash` credit), sets `finance.cashCents` from `accountBalanceCents`, appends a
     complete contractor work order, increments the
     `hire_contractor_crew:<year>:<week>:<service>` marker and applies +2
     contractor standing.
2. **Booked hire** (`bookOnly`/`startDay`):
   - At booking time the handler validates the window, overlap, cancellation term,
     horizon, per-week capacity, quote and offered rate, and persists a
     `scheduled` item of kind `contractor_booking` with `effectKind:
     'field_effect'` and `contractorSpec`.
   - At Night, `createLaborSystem` calls `settleDueContractorBookings`. For
     `productId === 'till'` it re-checks tillage conflict and trafficability, then
     `contractorBookingFieldEffect` calls `applyFieldOperationCompletion` with a
     synthetic completed order. Only after the effect applies does it post the
     locked `amountCents` to `contractor_expense`, remove the item and apply +2.
3. **What is durable vs booked-only.** The crew-day drawdown is the scheduled
   `quantity` (or the immediate marker); the locked cost is `amountCents`; the
   durable agronomic outcome is the mutated `state.fields` entry. The till pass
   does not wear an owned machine or burn owned fuel (`machineId: null`,
   `wearHours: 0`, `fuelCents: 0`).

## Findings

- **F-02 (Medium):** Contractor `till` never sets `seedbedPrepared` /
  `seedbedQuality`, because neither the immediate synthetic order nor
  `contractorBookingWorkOrder` carries a `till_soil` effect. Consequently a
  contractor-tilled field gets no `SEEDEBED_ESTABLISHMENT_BONUS_PCT` at planting,
  unlike the owned till path when depth/passes are supplied.
- **F-05 (Medium):** The till gate tests `isTrafficable(field.soil)` while the
  daily field readout is tile-aware; a drain-relieved field can be advertised as
  trafficable and still be refused.
