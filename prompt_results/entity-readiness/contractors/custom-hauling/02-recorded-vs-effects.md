# 2. What it actually does versus what it only records

## Scope

Verify that a `hauling` hire changes only crew-day bookings and the expense ledger, not bin stock, inventory, receivables or field state; that no hidden caller moves grain on a haul booking; and that the agent is told the next enabling tool is the real elevator/haul delivery path.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `hire_contractor` description explicitly labels `hauling` as recorded-only and names `schedule_delivery`/`haul_load`; `nextEnablingTool` is returned on success and on productless immediate haul refusal. | `src/farmbench/tools/registry/machinery/hire-contractor.ts:237-240,934-945,1527-1541` | source-verified + runtime-probed |
| **Reachable** | Callable in M/A/E when external labor is allowed; probe booked hauling through the dispatcher. | `hire-contractor.ts:231-245`; probe `bookedHire` | runtime-probed |
| **Executed** | Immediate path: `bookContractor` → lot check → ledger post → completed synthetic order with `machineId:null, operatorId:null`; booked path: scheduled item with `effectKind:'recorded_only'`. No call to `applyHaulWorkOrder` or any inventory/receivable mutation. | `hire-contractor.ts:832-1000,1450-1557`; `src/farmbench/engine/coop-system.ts:1047-1078,1525-1558` | source-verified |
| **Effective** | Probe: immediate haul with a 500-bu lot left inventory byte-identical, minted no `-ELEV` lot, changed no elevator tickets, and posted one expense/credit ledger entry. Booked hauling remained `effectKind:'recorded_only'` in `state.scheduled`; Night settlement returned the state unchanged from `contractorBookingFieldEffect` before posting the cost. | probe `immediateHaul`, `bookedHire`; `coop-system.ts:1052-1078` | runtime-probed + source-verified |
| **Observable & recoverable** | `recordedOnly:true` and `nextEnablingTool:'haul_load'` appear in tool data; observation booking has `recordedOnly`, `nextEnablingTool`, `standingOnSettle/Cancel`, `cancellationPenaltyCents`; settlement notice says "recorded only — no grain moved; deliver through schedule_delivery/scheduleHaul/haul_load/sell_spot". `workforce.ts#recordedOnlyContractorBookingsForState` exposes the same set. | `probe`; `observe-views.ts:8112-8186`; `coop-system.ts:1577-1579`; `workforce.ts:1478-1500` | runtime-probed + source-verified |
| **Settled & durable** | `effectKind` persisted on the scheduled item; no inventory lot/receivable; settlement removes the booking after posting. Pending booked cost is an obligation in NAV. | `hire-contractor.ts:733-770`; `scoring.ts:1671-1698`; probe `nightSettlement` | source-verified + runtime-probed |
| **Repeatable & economical** | Multiple calls reduce capacity through `hire_contractor_crew` / `custom_job_crew` markers; a recorded-only hire cannot mint grain or cash. Immediate path requires a lot and bushels despite moving nothing (F-09 Low). | `hire-contractor.ts:120-161,917-958,1534-1541`; probe `immediateHaul` | source-verified + runtime-probed |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Recorded-only set includes hauling | `RECORDED_ONLY_CONTRACTOR_SERVICES` | source-verified | pass |
| Booking persists recorded-only | `bookingItem.effectKind='recorded_only'` (`hire-contractor.ts:733-770`) | source-verified + runtime-probed | pass |
| Night effect is a no-op for recorded-only | `coop-system.ts#contractorBookingFieldEffect` lines 1052-1078 | source-verified | pass |
| No inventory/elevator movement on hire | `hire-contractor.ts` paths; `applyHaulWorkOrder` not called | runtime-probed | pass |
| Next enabling tool disclosed | `nextEnablingTool` tool data; observation booking; settlement notice | runtime-probed + source-verified | pass |
| Immediate hire asks for lot/bushels and echoes distance basis | `hire-contractor.ts:917-958,1534-1541` | runtime-probed | F-09 Low |
| Recorded-only disclosure helper | `workforce.ts#recordedOnlyContractorBookingsForState` | source-verified | pass |

## Findings

- **F-09 (Low)** immediate hauling hire requires `lotId`/`bushels` and returns `recordedLotId`/`recordedBushels`/`distanceKmBasis`/`distanceChargeCount`, although no grain moves; `recordedOnly` and `nextEnablingTool` are present and correct.

## Stage verdict

**Fully functional.** The documented recorded-only contract is honoured: only crew-day booking, expense and standing change; no grain, inventory, receivable, elevator ticket or field state moves. F-09 is a low-severity interface clarity issue, not a state leak.

