# Stage 8 — Interaction with fields, herds, machines and staff

**Verdict: Partial.** The hire binds a real field in M/A/E, the field effect is scoped to that field, and no owned machine or operator is double-counted. But the booked path leaves no work-order record, and no conservation gate consumes the residue the till removes.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 8.1 | The booking is keyed to a real `fieldId` looked up in `state.fields`; the tool is phase `M/A/E` | source-verified | `hire-contractor.ts` L285–288, L205 |
| 8.2 | `applyFieldOperationCompletion` copies the `fields` array and writes only `fields[fieldIndex]` for `order.fieldId` | source-verified | `src/farmbench/engine/crop-operations.ts` L1666–1671, L2017–2039 |
| 8.3 | The contractor path consumes no owned machine: `machineId: null`, `operatorId: null`, `fuelCents: 0`, `wearHours: 0`; no machine wear/fuel is posted | source-verified | `hire-contractor.ts` L1224–1260, L1308–1310 |
| 8.4 | No operator hours are accrued: the labour pass only counts orders with a non-null operator that is not `CONTRACTOR` | source-verified | `src/farmbench/engine/labor-system.ts` L586–614 |
| 8.5 | `till` is a separate branch from `tiling`, `plant`/`drill` and `combine_harvest`; only `till` reaches the `applyFieldOperationCompletion` till physics | source-verified | `hire-contractor.ts` L866–1209; `coop-system.ts` L982–1052 |
| 8.6 | Herds are not touched by the till branch (no livestock write in `applyFieldOperationCompletion`) | source-verified | `crop-operations.ts` L1833–2039 |
| 8.7 | The booked settlement applies the field effect but records no completed work order, unlike the immediate path | source-verified | `coop-system.ts` L1039–1050; `hire-contractor.ts` L1232–1271 |
| 8.8 | A caller-supplied `acres` smaller than the field is validated and then discarded: the service settles `field.acres` and does not echo it in `ignoredArgs` | source-verified | `hire-contractor.ts` L349–372, L680–711 |
| 8.9 | No conservation-compliance gate reads the field residue changed by till; `conservationCompliant` is only an application input for programs | source-verified | `src/farmbench/engine/programs.ts` L345, L378, L535, L628, L1082; no residue gate in `applyFieldOperationCompletion` |
| 8.10 | Erosion is settled per tick in agronomy from the field's tillage policy, not by the till pass itself | source-verified | `src/farmbench/engine/agronomy.ts` L1514; `src/farmbench/engine/tillage-policy.ts#TillagePolicy.erosionMultiplier` L12 |
| 8.11 | A till pass does not terminate an existing cover intercrop; termination is the separate `terminate_cover` operation | source-verified | `crop-operations.ts` L1621–1640 (terminate only), L1833–2039 (no intercrop write) |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` (`service: 'till'`, `fieldId`, `acres?`, `startDay?`); `set_tillage_system`; `start_work_order` (`operation: 'till'`) for owned kit.
- **Registration and availability predicate.** As Stage 1.
- **Handler.** `hireContractorToolEntry.tool.invoke`.
- **Engine mutation.** Field array entry only; workOrders/ledger/reputation in the immediate path.
- **Scheduler/Night caller.** Immediate synchronous; booked via `settleDueContractorBookings`.
- **Persisted state and invariants.** `field.*` tillage state; completed contractor order (immediate only); booked item removed at settlement.
- **Observation/alert.** Field state published in `observe-views.ts`; contractor order visible in work-order reads.
- **Ledger/NAV.** Contractor expense only; no machine depreciation/fuel/operator wage.
- **Exact source symbol.** `applyFieldOperationCompletion`; `contractorBookingWorkOrder`.
- **Evidence class.** source-verified.

## Findings

- **CT-12 (Low)** booked till leaves no work-order record.
- **CT-18 (Medium)** `acres` silently overridden without `ignoredArgs`.
- **CT-19 (Low)** no conservation gate reads till residue (scope note).
- **CT-20 (Low)** cover intercrop not terminated by till (scope note).

## Assessment

Crew-days genuinely substitute for an owned tractor/operator: the contractor brings its own kit, no fleet wear or operator fatigue is charged, and the locked rate already prices fuel. The field scoping is single-field. The remaining interaction gaps are record-keeping (`CT-12`), silent acreage authority (`CT-18`) and conservation/cover notes that are outside the narrow service but directly depend on the field state it writes.
