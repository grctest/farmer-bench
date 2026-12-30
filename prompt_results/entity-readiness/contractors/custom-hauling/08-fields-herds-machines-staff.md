# 8. Interaction with fields, herds, machines and staff

## Scope

Verify the booking consumes a real field and M/A/E phase without changing crop/soil state; that hired crew-days do not double-count labour; that livestock feed, bin drawdown and elevator receiving are touched only by the true delivery path; and that hauling stays distinct from trucking, combine_harvest, tiling and baling.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `hire_contractor` requires a field; `service` enum includes distinct `hauling`, `trucking`, `combine_harvest`, `tiling`, `baling`, `till`, `plant`, `drill`. | `machinery/hire-contractor.ts:258-287`; `contractor-capacity.ts:19-39` | source-verified |
| **Reachable** | Booking resolves `fieldId` from state (`UNKNOWN_FIELD`), rejects energy sites (`FIELD_IS_ENERGY_SITE`), and uses field acres; it does not require a mature crop or livestock. | `hire-contractor.ts:317-405` | source-verified |
| **Executed** | `hire-contractor.ts` writes only `scheduled` item (booked path) or ledger/order/marker (immediate path). For recorded-only hauling it never calls `applyFieldOperationCompletion`, `applySprayWorkOrder`, `contractorTileInstallEffect`, or `applyCropWorkOrderCompletion`. Booking does not bind a machine or operator (`contractorOrder` uses `machineId:null, operatorId:null`; no work order on booked path). | `hire-contractor.ts:1453-1508`; `coop-system.ts:1052-1078` | source-verified + runtime-probed |
| **Effective** | Probe: booking did not change field crop/soil data (no crop stand existed); immediate hire did not change inventory or elevator tickets; only contractor expense/crew marker and standing changed. No livestock/herd mutation. | probe `bookedHire`, `immediateHaul` | runtime-probed |
| **Observable & recoverable** | Observation describes the booking on the named field and week, `recordedOnly` and `nextEnablingTool`; no field effect is claimed. Settlement notice names the real delivery tools. | `observe-views.ts:8091-8186`; `coop-system.ts:1577-1579` | runtime-probed + source-verified |
| **Settled & durable** | Field state and inventory are untouched by the booking; the separate `schedule_delivery`/`haul_load`/`applyHaulWorkOrder` path owns grain intake, freight and receiving. `bookedCrewDaysForWeek` does not charge owned labour/machine hours. | `hire-contractor.ts:119-161,1453-1508`; `crop-haul.ts:467-535`; `logistics.ts:1019-1200` | source-verified |
| **Repeatable & economical** | Service IDs are distinct and cannot alias `trucking`/combine/tiling/baling; repeat calls count crew markers against the same pool. No shared labour double-count path was found. | `contractor-capacity.ts:19-96`; probe `immediateHaul` | source-verified + runtime-probed |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Real field required and used | `hire-contractor.ts:317-405`; `bookingItem.supplierId` | source-verified + runtime-probed | pass |
| Booking does not change crop/soil | no field-operation call on recorded-only path | source-verified + runtime-probed | pass |
| No owned machine/operator double count | `contractorOrder.machineId/operatorId = null` | source-verified | pass |
| Livestock/bins/elevator only via delivery path | `applyHaulWorkOrder`, `schedule_delivery` | source-verified | pass |
| Distinct from trucking/combine/tiling/baling | `ContractorService` union + service maps | source-verified | pass |
| Immediate hire `-ELEV` not minted | probe `immediateHaul` | runtime-probed | pass |

## Findings

No open finding in this stage. The prior historical HL-01 caveat (immediate haul moving grain) was not observed in current source or probe.

## Stage verdict

**Fully functional.** The hauling hire is a genuine field-scoped recorded-only booking; it does not alter field, herd, machine, staff, bin or elevator state, and it remains distinct from the other contractor services and from the real delivery path.

