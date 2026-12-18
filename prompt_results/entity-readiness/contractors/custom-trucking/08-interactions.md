# Stage 8 — Interaction with fields, herds, machines and staff

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does the booking consume a real `fieldId` and phase M/A/E without changing the field's crop, soil or bin state; do hired trucking crew-days substitute for an unavailable owned truck/operator without double-counting labour; do CDL/farm-exemption and axle rules bind the driver on the real delivery; and does the service stay distinct from `hauling`, `combine_harvest`, `till` and `plant`?

**Stage result: Pass with a documented limitation.** The booking touches no field, herd, machine or staff state, and it double-counts no owned labour. It also does not *substitute* for anything: no delivery path reads the booking, so the hire is a parallel cost rather than a truck or operator. The CDL/axle rules bind the real delivery, and the service is distinct from the other services.

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| A booking requires a real field id | source-verified | `hire-contractor.ts` (285-288); `REQUIRED_TOOL_ARGS.hire_contractor` (`registry.ts` 516-519); `assertScheduledItems` requires the field (invariants-extra 767-769) | Pass |
| Booking is limited to phase M/A/E | source-verified | Tool phase (hire-contractor 205) | Pass |
| A booking changes no field crop, soil or bin state | source-verified | Booked branch writes only the scheduled item (641-678); Night effect returns early for recorded-only (`coop-system.ts` 982-1000) | Pass |
| An immediate trucking hire changes no field or bin state | source-verified | `hireContractorToolEntry` trucking branch has no field write; no inventory write (1211-1303) | Pass |
| No owned machine is worn or fuelled by a trucking hire | source-verified | Response `fuelCents: 0`, `wearHours: 0`, `machineId: null` (1308-1310); no `machinery` write in the handler | Pass |
| No owned worker hours or fatigue are charged | source-verified | No `labour`/`workerSeams` write in the handler; settlement is in the labor Night pass, not an assignment | Pass |
| Hired crew-days substitute for an unavailable truck/operator | source-verified | No consumer: `haul_load` capacity reads the owned fleet (`scheduler/capacity.ts#capacityResourcesForState`), freight is independent of any booking, and `contractorBookingFieldEffect` returns early | Not implemented (documented limitation) |
| No double-counting of labour | source-verified | The booking is not a work order and does not bind an operator; the owned-crew path is unaffected | Pass |
| CDL/150-mile exemption and axle limits bind the real delivery driver | source-verified | `registry-work-order-activation.ts` (533-629); `task-assignments.ts#cdlGateForHaul`; `calibrated-livestock.ts#axleLimitLb` | Pass |
| `trucking` is distinct from `hauling` | source-verified | Different service id, rate and pool (`contractor-capacity.ts` 27-37, 80-90, 110-120); both recorded-only with operation `haul` | Pass (shared plumbing) |
| `trucking` is distinct from `combine_harvest`, `till`, `plant` | source-verified | Separate service ids; those services take real field-effect branches (`hire-contractor.ts` 866-1210) while trucking does not | Pass |
| Herds are untouched | source-verified | No livestock read or write in the trucking branch | Pass |
| The named lot/bushels are reserved against another use | source-verified | Read-only checks (802-845); no reservation (TRK-L5) | Fail (TRK-L5) |

## Full trace

- **Public tool/action and schema.** `hire_contractor` with `service: 'trucking'`; `fieldId` required by the registry; `lotId`/`bushels` required only on the immediate path.
- **Registration and availability predicate.** As stage 4.
- **Handler.** `hireContractorToolEntry` (209-1316).
- **Engine mutation.** Immediate: one ledger posting, one completed record-only work order, +2 standing. Booked: one scheduled item.
- **Scheduler/Night caller.** Night settlement posts the ledger and standing; the scheduler never binds the booking.
- **Persisted state and invariants.** `contractor_booking` with `supplierId` = field; no field/machine/livestock/worker writes.
- **Observation/alert.** Booking row with `fieldId`, `standStage`, `recordedOnly`, `nextEnablingTool`; `enablingApplied` is false for trucking because only bound spray/plant orders count.
- **Ledger/NAV settlement.** `contractor_expense` debit, cash credit.
- **Exact source symbols.** `hireContractorToolEntry`, `contractorBookingFieldEffect`, `settleDueContractorBookings`, `capacityResourcesForState`, `cdlGateForHaul`, `axleLimitLb`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-L5 (Low)** — the immediate trucking hire reads and echoes a lot/bushel count without reserving it.

## Stage verdict

The hire is side-effect-free outside the expense/standing seam and cannot perturb field, herd, machine or staff state. Its crew-days are a record, not a substitute for owned capacity; that is the documented recorded-only design, and the audit records it rather than inventing a hidden effect.
