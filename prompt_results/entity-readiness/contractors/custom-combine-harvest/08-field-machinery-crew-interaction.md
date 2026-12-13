# Stage 8 - Interaction with fields, machinery and crew

**Claim under test:** the booking consumes a real `fieldId` in phase M/A/E; harvest settlement changes only that field and its inventory; a compatible header/machine state is honoured when supplied; crew-days substitute for unavailable operator capacity without double-counting owned labour; nearby herds, hives and fields are not spuriously damaged; and the service stays distinct from owned-machine work orders.

## Verdict: Fully functional (Low `CH-09`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field consumed | `src/farmbench/tools/registry/machinery/hire-contractor.ts:277-324,633-665`; invariant `src/farmbench/engine/state/invariants-extra.ts:737-765` | source-verified | Pass |
| Phase M/A/E | tool phase `hire-contractor.ts:196`; dispatcher `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Harvest touches only that field | `src/farmbench/engine/crop-completion-harvest.ts:358-376` indexes the field and writes `fields[fieldIndex]` | source-verified | Pass |
| Inventory is the harvested lot | `src/farmbench/engine/crop-completion-harvest.ts:1310-1350` | source-verified | Pass |
| No owned-machine wear or fuel | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1101-1103`; response `:1182-1184` (`fuelCents: 0`, `wearHours: 0`, `machineId: null`) | source-verified | Pass |
| Contractor order is distinct | `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` at `hire-contractor.ts:1109-1137`; booked order `src/farmbench/engine/coop-system.ts:695-717` | source-verified | Pass |
| No operator double count | No worker/fatigue/owner-hour write in either path | source-verified | Pass |
| Header honoured when supplied | `hire-contractor.ts:863-910` | source-verified | Pass immediate; booked path supplies none (`CH-01`) |
| Nearby herds/hives untouched | No livestock or apiary write in `hire-contractor.ts` or `contractorBookingFieldEffect` | source-verified | Pass |
| Field stand cleared only on success | `src/farmbench/engine/crop-completion-harvest.ts:416-419` throws before maturity flush | source-verified | Pass |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` vs write `hire-contractor.ts:647-656` | source-verified | Fail - undeclared field (`CH-09`, Low) |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** As stage 1.
- **Handler.** Field validation, whole-field acres, harvest branch.
- **Engine mutation.** Harvest clears the stand and writes inventory; no machinery/worker mutation.
- **Scheduler/Night caller.** Booked harvest via `settleDueContractorBookings`.
- **Persisted state and invariants.** Field and inventory only, plus the booking removal and reputation.
- **Observation and alerts.** Field stage is published in the booking row (`standStage`).
- **Ledger/NAV.** Separate entry.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-09` (Low): `contractorSpec.startDay` is written and read by the capacity split (`hire-contractor.ts:121`) but is absent from the declared `ScheduledItemState.contractorSpec` type.
