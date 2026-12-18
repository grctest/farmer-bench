# Stage 2 - Acquisition

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (input, machine and fuel acquisition work; higher-tier machine acquisition is unreachable without hiring - F-03).

## Scope

`order_input`, `buy_machine`/`lease_machine`, and the persona boundary around `hire_contractor`/`get_contractor_market`. Decide from current availability predicates whether custom work violates the persona, then verify delivery, machine condition/fuel, cash and owner installation/operating hours.

## Persona boundary decision

`hire_contractor` is registered with `available: externalLaborAllowed` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:199-207`) and `externalLaborAllowed` defaults to true when `runConfig.allowExternalLabor` is absent (`src/farmbench/engine/labour-management.ts#externalLaborAllowed`). `get_contractor_market` has no gate at all (`src/farmbench/tools/registry/machinery.ts:1949`). The tools are therefore *available*, but the prompt defines the persona as "the owner is the entire crew", so booking contractor crews or custom-hire windows is treated as out of persona and deliberately ignored. `labour-management.ts#crewStrategyHint` states this honestly: `crew: 0 hired; a solo run is viable - hire_worker and delegation are optional`. Custom work is a legitimate choice for a solo farmer in the real world; the audit records the boundary rather than assuming it.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `order_input` | `src/farmbench/tools/registry/inputs.ts:158`, order 51, phase `M/A/E` | validates product/supplier/variety/refuge, places order | writes input order + pending delivery; cash debit | delivery tick next morning | `pendingInputs`; inventory on arrival | `dueDay`/`etaTick` in result | debit input expense / credit cash | `src/farmbench/engine/input-market.ts#placeInputOrder` | source-verified |
| Exposed | `buy_machine` | `src/farmbench/tools/registry/machinery.ts:831`, order 44, phase `M/A/E` | catalog lookup, tier gate, options parse, cash/finance | appends machine, posts purchase | delivery lead time; `MACHINE_DELIVERED` notice | fleet record, condition, fuel | queue position in result | equipment debit / cash credit | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | source-verified |
| Exposed | `lease_machine` | `src/farmbench/tools/registry/machinery.ts:1681`, order 68, phase `M/A/E` | same catalog/tier gate, lease pricing | appends leased machine, first month due | 11 monthly `lease_payment` items; Night `machineryLeaseNight` | lease expiry stamp; no sale/auction | expiry in result | lease expense / cash | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Exposed (out of persona) | `hire_contractor` | `machinery/hire-contractor.ts:199`, order 72, phase `M/A/E`, `available: externalLaborAllowed` | capacity-checked booking | contractor order / booked crew-days | `settleDueContractorBookings` | booking records, 25% cancellation term | `get_shared_market`/`get_contractor_market` quotes | contractor expense / cash | `src/farmbench/engine/contractor-capacity.ts#bookContractor` | source-verified |
| Exposed (out of persona) | `get_contractor_market` | `machinery.ts:1949`, order 71.9, phase `*` | read-only market view | none | none | reads capacity state | eight-week crew-day view | none | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` | source-verified |
| Reachable | input + machine + fuel | no `available` predicate; cash and catalog bound; fuel delivered through `refuel` and the yard tank | - | - | - | - | - | - | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Reachable **blocked** | T2/T3 `buy_machine`/`lease_machine` | tier gate reads `operatorQualifiedTiers` (no writer) or an employed worker's `equipment_training` | refuses `TIER_NOT_QUALIFIED` naming `manage_workforce certify equipment_training` | - | - | - | - | - | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |
| Executed | delivery/condition/fuel | `machineAvailableOrdinal` gates binding; delivery notice from `applyDeliveryNotices`; `machineGrounded` and cold-start gates | - | machine condition, outOfService, readyTick | `createMachinerySystem` | fleet invariants | `MACHINE_DELIVERED`; low-fuel observation | repairs debit | `src/farmbench/engine/machinery.ts#machineGrounded`; `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` | source-verified |
| Settled | owner install hours | `build_structure` adds `spec.ownerHours` to `workedHoursToday` when no contractor; `repair_machine` and machinery actions add owner hours | - | wellbeing hours | Night wellbeing advance | `workedHoursToday` | capacity readout | owner labour is zero-cost (`OWNER_LABOR_COST_CENTS_PER_HOUR` = 0) | `src/farmbench/tools/registry/machinery-repair.ts:403-404` | source-verified |

## Full trace

1. **Inputs.** `order_input` is admitted in `M/A/E`. The handler resolves the product, supplier policy, optional variety (premium/discount), refuge attestation (caller refuge acres are echoed as `ignoredArgs` and checked against the persisted 20% seam, `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`), and places a catalog-priced order. Delivery is next-morning and `dueDay`/`etaTick` are reported. Planting before delivery is refused as `NEEDS_INPUT_DELIVERY`, so the solo agent has a clear ordering constraint rather than a silent no-op.
2. **Cash and standing.** The order posts through the input supplier's standing-priced path (`inputAvailability`, service-fee multiplier). A solo farm starts with 10,000,000c cash, so ordinary seed, diesel and feed orders are affordable; no worker is involved.
3. **Machines.** `buy_machine`/`lease_machine` resolve the catalog row, apply factory options, charge cash or set up financing, and append the machine. New large kit observes the catalog lead time; used listings deliver immediately. Owner time is charged on purchase (`workedHoursToday`) where the handler prices it.
4. **Tier gate (defect F-03).** Before any purchase/lease, `machineTierAllowedFor` returns true only for T1, or when `state.machinery.operatorQualifiedTiers` includes the tier, or when an employed worker holds `equipment_training`. `operatorQualifiedTiers` has **no writer** in `src/farmbench` (grep: only the type declaration and this reader), and `manage_workforce action=certify` routes to `attemptCertification(state, workerId, ...)`, which requires a worker record that is `employed` (`src/farmbench/engine/workforce.ts:1032-1043`). The opening state has no labour record at all (`src/farmbench/engine/scenario.ts#buildStartingState`), and the persona never hires. Therefore the six T2 and three T3 catalog machines (including `combine_class9`, `planter_16row`, `sprayer_self_propelled`, `irrigation_pivot`, `row_crop_tractor_300`, potato kit) are permanently unbuyable and unleasable for the strict solo persona, and the advertised recovery hint points at a hired-worker tool.
5. **Fleet condition and fuel.** Machines bind only when delivered, serviceable, not grounded, not laid up and not lease-expired (`machineCapabilityVerdict`, `resolveFleetBinding`). Activation preflights fuel against the 5 L reserve (`FUEL_RESERVE_INSUFFICIENT` with `enablingTool: refuel`). `refuel` fills from the yard tank; opening diesel is a 1,000 L clean summer lot. A solo agent therefore has a working acquisition-to-operation path for T1 kit.
6. **Contractor boundary.** `get_contractor_market` is a pure read (no cash). `hire_contractor` posts a locked cost and crew-days and is available by default; the persona ignores it. No solo-required tool is hidden by this boundary (contractor tools are additive).
7. **Owner installation/operating hours.** Structure builds and repairs charge `workedHoursToday`; owner labour is explicitly unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`) and settles through the Night wellbeing advance. The 12 h activation gate is stage 3/4 material (F-05).

## Defects and notes

- **F-03 (High):** T2/T3 acquisition unreachable without hiring; `operatorQualifiedTiers` is a dead state seam. The catalog advertises 9 higher-tier machines and both acquisition tools point at `manage_workforce certify`, which is a hired-worker action.
- **Boundary note:** custom work (contractor crews, custom-hire windows, booked harvest crews) is available but out of persona. The audit does not treat it as a defect; it records that the persona's only machine/crew scale-up path is T1 purchases plus owner hours.

## Residual risk

- No purchase, lease or delivery was executed; lead-time and delivery-notice behavior is source-verified only.
- The catalog tier distribution was read from `src/farmbench/catalog/data/equipment.json` (committed data) at this revision.
