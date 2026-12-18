# Stage 2 — What it actually does versus what it only records

**Verdict: Partial.** A `till` hire is a real field operation through `applyFieldOperationCompletion`, not a booked-cost record, but it is a *fixed shallow pass*: the synthetic order carries no `till_soil` effect, so the seedbed seam is never written.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 2.1 | Immediate `till` runs `applyFieldOperationCompletion` on a synthetic completed order | source-verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` L1183–1209 |
| 2.2 | The till branch changes residue, compaction, deep compaction, rooting depth, soil organic matter, weed seedbank, phosphorus stratification, plow flag, failed-stand clearing, `lastTillageDay/YearIndex` and lime incorporation | source-verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` L1833–2039 |
| 2.3 | `seedbedPrepared`, `seedbedQuality` and `seedbedYearIndex` are written **only when** `order.effectData.kind === 'till_soil'` | source-verified | `src/farmbench/engine/crop-operations.ts` L1871–1878, L1906–1913 |
| 2.4 | The contractor's synthetic till order carries **no** `effectData` | source-verified | `hire-contractor.ts` L1187–1207; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` L854–894 (called at L1043–1049 with no effect data) |
| 2.5 | Planting earns up to +8% establishment only from a same-year `seedbedPrepared` with `seedbedQuality` | source-verified | `src/farmbench/engine/crop-interventions.ts` L108–126 (`SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08`), `src/farmbench/engine/crop-completion.ts` L1036 |
| 2.6 | The owned-machine till path can pass validated `depthCm`/`passes` and therefore can earn the seedbed stamp | source-verified | `src/farmbench/tools/registry-work-orders.ts#planTillEffect` L420–458, L981–986 |
| 2.7 | The immediate hire posts one ledger entry (`contractor_expense`/cash) and appends a completed contractor work order; the field effect is applied before the post | source-verified | `hire-contractor.ts` L1211–1226, L1232–1276 |
| 2.8 | The booked path applies the field effect at Night through the same till branch, then charges the locked cost once and removes the booking | source-verified | `coop-system.ts#settleDueContractorBookings` L1138–1457; `#contractorBookingFieldEffect` L1039–1050 |
| 2.9 | A booked till does not append a completed work order to `state.workOrders` (the immediate path does) | source-verified | `coop-system.ts` L1039–1050 vs `hire-contractor.ts` L1232–1271 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` with `service: 'till'`, `fieldId`, optional `acres`, `startDay`/`bookOnly`, `rate`/`rateCentsPerAcre`. No depth/passes arguments are read by the handler.
- **Registration and availability predicate.** `hireContractorToolEntry`, phase `M/A/E`, `available: externalLaborAllowed`.
- **Handler.** `hireContractorToolEntry.tool.invoke` (`hire-contractor.ts`).
- **Engine mutation.**
  - Immediate: `applyFieldOperationCompletion(next, syntheticTill, next.clock)` (L1208). `machinePhysicsForOrder` finds no machine (`machineId: 'CONTRACTOR'`), so physics is empty and `conditionFactor` defaults to 1. `depthCm` defaults to 10, `passes` to 1, `seedbedQuality` to 0, `weedMultiplier` to 0.9, `residueRetention` to the policy value (0.5 conventional), `compactionRetention` to 0.7.
  - Booked: the same call inside `contractorBookingFieldEffect` with the booking's order.
- **Scheduler/Night caller.** Immediate is synchronous in the tool call. Booked is `settleDueContractorBookings` inside `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts` L550–555), called on the Night phase for both crewed and owner-only farms.
- **Persisted state and invariants.** Immediate: completed `WorkOrderState` in `state.workOrders`, ledger, cash, reputation. Booked: field-state writes plus ledger; the booking is removed. `assertStateInvariants` validates ledger balance and scheduled items.
- **Observation/alert.** `effect: 'tilled'` in the immediate result; booked settlement emits `CONTRACTOR_BOOKING_SETTLED`. Field state (residue, compaction, tillage stamps) is readable in field observations.
- **Ledger/NAV.** Immediate: `postLedgerEntry` debits `contractor_expense` and credits `cash` for `round(ratePerAcre × acres)` (L1211–1226). Booked: the same at settlement (L1414–1434). The field-state change feeds NAV only through the soil-quality bucket (see Stage 9).
- **Exact source symbol.** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `hire-contractor.ts` L1183–1209.
- **Evidence class.** source-verified.

## Findings

- **CT-02 (High)** — contractor till never prepares the seedbed seam. See [findings-and-fixes.md](findings-and-fixes.md#ct-02-high--contractor-till-never-prepares-the-seedbed-seam).
- **CT-12 (Low)** — booked till writes no completed work order. See [findings-and-fixes.md](findings-and-fixes.md#ct-12-low--booked-till-leaves-no-work-order-record).

## Assessment

The distinction the prompt asks for is real but incomplete: crew-day booking, locked cost and durable field state are three separate artifacts, and durable field state **is** written (residue, compaction, soil, weeds, tillage stamps). It is not a "pay 2,500–6,250¢/acre and leave the field unchanged" path. What is missing is the seedbed half of the operation: `seedbedPrepared`/`seedbedQuality`/`seedbedYearIndex` remain unset, so the establishment credit that an owned till can earn is unreachable from custom tillage.
