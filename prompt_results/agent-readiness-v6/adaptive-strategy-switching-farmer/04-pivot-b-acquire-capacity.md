# Stage 4 — Pivot B: acquire capacity

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Partially functional.** Leasing or buying land, hiring a hand,
buying a machine and activating work all mutate state that the same run reads
immediately. The one systemic gap is that land acquired after opening is never
given zones or a grid reference, so the "one realism mode" applies only to the
opening field (AS-07).

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `create_lease` | `leasesToolEntries` (`tools/registry/leases.ts`), order 28, leases domain, `M/A/E`; params `parcelId`, `acres`, `structure`, `landlordId`, `leaseId` | `leasesToolEntries` handler | Appends a `LeaseAgreement`, a `land.parcels` row (tenure `leased`) and a new field | `leaseIdentityConflict` rejects duplicate id or a second active lease on the parcel; `assertLand`; lease invariants | `get_lease_status`; `ENABLING_TOOL` hints on refusal | No cash at signing; rent posts days 1/215 | source-verified | Exposed |
| Reachable | `create_lease` | Requires owner binding authority; `parcelId` required by `REQUIRED_TOOL_ARGS` | `hasLeaseBindingAuthority` | No domain prerequisite | Any catalog parcel not already held; starting lease is held so only other parcels qualify | `UNAUTHORIZED_BINDING` names `assign_report`; `ALREADY_HELD`; `UNKNOWN_PARCEL` | Cash not required at signing | source-verified | Reachable |
| Effective | new field enters `plant_field` | `fieldWorkToolEntries` order 11 | `createPlantingWorkOrder` | Reads the live `state.fields` array | New field is `trafficable: true` with soil; **no `zones`, no `gridRef`, no `microclimate`** | `plant_field` whole-field path works; zone-scoped requests cannot target it | Seed and input costs | source-verified | **Partial (AS-07)** |
| Exposed / Reachable | `buy_land` | `leasesToolEntries`, order 29, hand-written closed schema with `parcelId` alternatives | `leasesToolEntries` handler | Posts `land`/`cash` (+ `term_loan` when financed), appends or flips a parcel, appends a field | `parcelMinimumDownPaymentCents` enforces LTV floor; `recordPurchaseBasis`; `assertLand` requires owned market value | `INSUFFICIENT_FUNDS` names `borrow_operating_line`; `NOT_FOR_SALE`; `ALREADY_HELD` | Closing costs 2%; mortgage loan record | source-verified | Reachable |
| Effective | bought field enters `plant_field` | Same as above | `createPlantingWorkOrder` | Field appended with soil only | No zones/gridRef/microclimate | Whole-field only | Same | source-verified | **Partial (AS-07)** |
| Exposed / Reachable | `hire_worker` | `laborToolEntries` (`tools/registry/labor.ts`), order 47, labor domain, `M/A/E`; `available: externalLaborAllowed` | `laborToolEntries` handler | Appends an employed `WorkerState` | `OWNER_SPAN_OF_CONTROL` headcount cap; wage band clamp; onboarding ramp | `get_hire_market`; `HEADCOUNT_EXCEEDED`; `CATALOG_REQUIRED` | Hiring cost and wages | source-verified | Reachable |
| Effective | hired hand enters `get_action_capacity` | `get_action_capacity` order 9 | `capacityResourcesForState` | `crew = 1 + employed`, multiplied by onboarding factor | Fatigue/shift caps applied per assignment | `schedulableCrew`, `availableCrewHours` update on the next call | Wages payable | source-verified | Effective (discounted during ramp) |
| Effective | hired hand qualifies an order | `activate_work_order` order 12; `resume_work_order` order 45 | `operatorQualifiedForOperation` | Checks employed, skill floor, specialty, shift cap, certifications | Order `operatorId` must reference an employed worker (`assertWorkOrders`) | `OPERATOR_EXHAUSTED` names reassignment | Pay accrual | source-verified | Effective |
| Exposed / Reachable | `buy_machine` | `machineryToolEntries` (`tools/registry/machinery.ts`), order 44, machinery domain, `M/A/E` | `machineryToolEntries` handler | Appends a `MachineState`; posts cash/equipment (or term loan) | Catalog price and options; id allocated above live references (`nextMachineId`); repeated same-day orders idempotent | `UNKNOWN_EQUIPMENT`, `INSUFFICIENT_FUNDS` | Balanced posting | source-verified | Reachable |
| Effective | machine enters dispatch capacity | `get_action_capacity`; `activate_work_order` | `capacityResourcesForState` counts delivered, serviceable machines; `activateOperationWorkOrder` derives capacity from state | New machines may be undelivered during catalog lead time; used listings deliver immediately | `machineCapabilityVerdict` binds implement/power/attachment | `NO_CAPABLE_EQUIPMENT` names `configure_machine` | Fuel/wear on work | source-verified | Effective (subject to delivery) |
| Executed | `activate_work_order` | `schedulerToolEntries` order 12 | `activateOperationWorkOrder` | Binds machine + qualified operator; may queue when crew is saturated | Active/reserved orders must bind both (`assertWorkOrders`) | `QUEUED` returns an activation path; capability refusals drop the proposal | No cash at activation | source-verified | Executed |
| Repeatable | second lease / second hire | Same tools | Same handlers | Each adds independent records | Ids monotonic; caps enforced | Capacity rises each time | Each obligation posts | source-verified | Repeatable |

## Trace

1. **Land in.** `create_lease` requires a catalog parcel id and owner binding
   authority, refuses a parcel already held, materializes the lease, the parcel
   row and a field with soil, and does not charge cash at signing. `buy_land`
   quotes the catalog price, adds 2% closing, enforces the LTV floor on a
   financed purchase, and posts a balanced entry. Both append a field to the live
   array, so `plant_field` can target it in the same run.
2. **The realism gap.** The opening field is built by
   `buildStartingState` with `buildOpeningStripZonesForField`, per-zone soils and
   a `gridRef` (`attachRealismZonesToField`). No other field producer does this:
   `create_lease`, `buy_land` and `bid_on_land_auction` all append a bare field.
   `gridTickEnabled` is a global `some(...)` over fields, and
   `applyGridTickToState` skips any field without both `gridRef` and `zones`
   (`continue` at the loop head). `define_management_zones` can add zones later,
   but no tool can add a `gridRef`; the only producer is `scenario.ts`. The new
   acres therefore never get per-cell water/ET/GDD/nutrient truth or the closed
   quality read that scoring uses.
3. **People in.** `hire_worker` appends an employed hand if external labor is
   allowed. `capacityResourcesForState` recomputes `crew = 1 + employed` and an
   onboarding multiplier on every call, so `get_action_capacity` and dispatch
   see the hand immediately; assignment then passes the same
   `operatorQualifiedForOperation` gate (employed, skill floor 0.5, specialty,
   shift cap, certification). A newly hired low-skill hand can be hired at 0.3
   but cannot take field work until trained or ramped past the 0.5 floor.
4. **Machines in.** `buy_machine` appends the machine and posts the ledger
   entry. Capacity counts only delivered, serviceable machines, so a
   catalog-lead-time purchase is real but not yet a slot; a used listing is
   immediate. `activate_work_order` binds a machine and a qualified operator, or
   queues with an explicit activation path.
5. **Stability.** Adding fields, people or machines never changes
   `standardSystemNames`; the same twelve physics systems run in the same order
   and read the richer state.
6. **Recovery.** Refusals are specific (`ALREADY_HELD`, `INSUFFICIENT_FUNDS`,
   `HEADCOUNT_EXCEEDED`, `NO_CAPABLE_EQUIPMENT`, `QUEUED`) and leave state
   unchanged. Re-leasing or re-hiring after an exit is blocked only by the
   defects in Stage 5 (AS-06, AS-05).

## Stage findings

- **AS-07 (Medium)** materialized fields never inherit zones or grid truth.
