# Stage 9 — Interaction with the enterprise it serves

**Stage verdict: Fully functional.** The sprayer's calibration failure posts to `crop_protection` and publishes a drift notice, work-order binding/observation make the state visible, and `hire_contractor` is a genuine capacity-bounded spray fallback. A blocked pass fails safe rather than applying chemical for free.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Calibration → crop_protection | `machinery-system.ts#applyCalibrationConsequences:1281-1301` posts `crop_protection`/`cash` waste and stamps `overapplyPct`/`overlapPct`; `agronomy-spray-efficacy.ts#sprayEfficacyForField` haircuts crop efficacy | Confirmed — `source-verified` |
| Drift notice | `SPRAYER_UNCALIBRATED` notice (#1302-1311), enabling tool mapped at `observe-alerts.ts:4430`; `community.ts#sprayDriftDecision` + `recordDriftComplaint` derive standing/price consequences | Confirmed — `source-verified` |
| Observation | `engine/observe.ts#buildObservation` projects work orders, notices, deadlines and opportunities; proposed/paused orders surface with enabling tools | Confirmed — `source-verified` |
| Binding visibility | `machine-capability.ts#machineCapabilityVerdict` verdict shared by activation and dispatch; `registry-work-order-activation.ts#withActivationView` stamps workOrderId/status/enabling tool on proposals | Confirmed — `source-verified` |
| Contractor fallback | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` service `spraying` (valid services #231): requires productId + positive rateLPerAcre for a real crop effect (#995-1016), consumes inventory through `applySprayWorkOrder`, checks PPE (`sprayPPEStocked`) and label context (#1092-1142), capacity-bounded by `contractorPoolCrewDays` | Confirmed — `source-verified` |
| Fail safe | `createSprayWorkOrder` refuses label/hygiene/inventory violations without state change; `activateOperationWorkOrder` refuses uncertified/grounded/out-of-service/under-reserve orders; no free chemical application | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** `hire_contractor` (order 72 in `registry/machinery.ts`, phase M/A/E) with `service`, `fieldId`, `productId`, `rateLPerAcre`, `startDay`/`bookOnly`, `acres`, `rateCentsPerAcre`; `get_observation`/`get_work_orders` (phase `*`) expose state.
- **Registration / availability.** `hire_contractor` additionally gated by the run's external-labor policy in `registry.ts#availableToolsForState`; no duplicate registrations.
- **Handler → engine mutation.** `hireContractorToolEntry` → capacity quote/book → `bookContractor`/`applyContractorBookings` → immediate spray path stamps work order and calls `applySprayWorkOrder` → inventory/field/ledger postings once per booking id.
- **Scheduler / Night caller.** `coop-system.ts#settleDueContractorBookings` settles deferred spray work at Night (finance-night `runNightDomainPasses`), 25% forfeiture on stale bookings; machinery Night pass posts sprayer calibration consequences.
- **Persisted state / invariants.** `state.workOrders[]`, `state.extendedSystems.contractorBookings`, `state.fields[].cropStand`, `state.inventory[]`, notices; `state/invariants.ts` bounds bookings and work orders.
- **Observation / alert.** `buildObservation` + `observe-alerts.ts` publish `SPRAYER_UNCALIBRATED`, contractor capacity/market rows, paused-proposal alerts naming `activate_work_order` and machine-breakdown recovery naming `repair_machine`.
- **Ledger / NAV settlement.** Contractor booking locks cost (`contractor_expense`/`cash`), spray settlement posts `crop_protection`/`inventory`; calibration waste posts `crop_protection`/`cash`; NAV machinery bucket from resale.
- **Exact source symbols.** `machinery-system.ts#applyCalibrationConsequences`; `observe.ts#buildObservation`; `machine-capability.ts#machineCapabilityVerdict`; `hire-contractor.ts#hireContractorToolEntry`, `#contractorContext`; `community.ts#sprayDriftDecision`.

Note: the machine-breakdown paused-order alert names `repair_machine` and `activate_work_order`; it does not explicitly name `hire_contractor` as an immediate substitute. The contractor service itself is a genuine, gated fallback (`source-verified`), so this is an observability nicety rather than a dead seam.
