# 02 Capital

Stage tools: `buy_machine` (`M/A/E`), `lease_machine` (`M/A/E`), `refuel` (`M/A/E`), `schedule_maintenance` (`E`), `repair_machine` (`M/A/E`), `manage_shop` (`M/A/E`, `due`/`order`/`open`/`complete`/`upgrade`/`status`).

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona scenario seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified** (no runtime probe, no committed artifact).

## Exposure and registration

| Tool | phase | domain | registry | availability | schema |
|---|---|---|---|---|---|
| `buy_machine` | `M/A/E` | `machinery` | `tools/registry/machinery.ts:874` | none | generated fallback (76 props) |
| `lease_machine` | `M/A/E` | `machinery` | `tools/registry/machinery.ts:1802` | none | generated fallback (47 props) |
| `refuel` | `M/A/E` | `machinery` | `tools/registry/machinery-logistics.ts:774` | none | generated fallback (40 props) |
| `schedule_maintenance` | `E` | `machinery` | `tools/registry/machinery.ts:1733` | none | generated fallback (34 props) |
| `repair_machine` | `M/A/E` | `machinery` | `tools/registry/machinery-repair.ts:57` | none | hand-written schema (5 props) |
| `manage_shop` | `M/A/E` | `machinery` | `tools/registry/shop.ts:27` | none | generated fallback (19 props) |

All six are registered once, non-placeholder, `agentSafe !== false`; `availableToolsForState` adds no `available`/`prerequisite` gate for any of them. `schedule_maintenance` is deliberately blocked outside `evening` (`isToolAvailableInPhase`, `tools/registry-types.ts:152`).

## Trace

### Acquisition — `buy_machine` / `lease_machine`

- Handler: `machinery.ts:880` (`buy_machine` invoke) and `:1808` (`lease_machine` invoke), both requiring `context.catalog.equipment.machines` (returns `CATALOG_UNAVAILABLE` when absent).
- Gates, in order: tier qualification (`machineTierAllowedFor`, `engine/equipment-acquisition.ts:38` → `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce`), used-listing availability, factory-option validation, `latePlantingWindowVerdict` (`machinery.ts:~525`; only fires when a crop scope/explicit crop is given), machine-id issuance through `nextMachineId` (caller `machineId` is ignored and echoed in `ignoredArgs`), `duplicateEquipmentAcquisition` (`DUPLICATE_EQUIPMENT`, enabling `sell_machine`), daily idempotency marker `equipment_order:` in `programsState.applications`.
- Lead time: new kit observes `equipmentLeadTimeDays`; used kit delivers same tick. `lease_machine` rejects `LEAD_TIME_EXCEEDS_HORIZON` (`machinery.ts:~1875`) — `buy_machine` has no equivalent horizon guard (verified by inspection of the buy handler, which only uses `leadTimeDays` for delivery depth/queue position).
- Financing: `buy_machine` optionally routes through the shared `dealer_financing` credit product (`machinery.ts:880` description + `dealerQuote`); the ledger leg is posted after the credit check, and `buyMachine` (`engine/equipment-acquisition.ts:49`) owns the asset-side insertion (`recordPurchaseBasis` for tax basis).
- Lease: first month debited via `leaseMachineCostCents` (`engine/equipment-acquisition.ts:159`); 11 remaining payments written as `kind: 'lease_payment'` scheduled items (`machinery.ts:1971`) and settled by the Night obligation pass (`engine/finance/obligations-night.ts:503-575`, `'lease_payment'` in the settled-kind list at `:54`). Leased kit carries no equity and is repossessed at stored expiry.
- Owner hours: `EQUIPMENT_ACQUISITION_OWNER_HOURS.buy/.lease = 0.25` (`engine/equipment-acquisition.ts:27`).

### Fuel — `refuel`

- Handler `machinery-logistics.ts:780`: validates positive integer `litres`; yard fill reads the 2,000 L tank, falls back to a next-morning delivery when the yard runs short, adds bulk tiers (2 % at 500 L, 5 % at 1,000 L) and an elevator-pump premium; winter grade protects cold starts.
- Persisted fuel lots carry `fuelGrade`, `fuelContaminationPct`, `fuelQualityStamp` (opening lot `engine/scenario.ts:72-82`), and `machineFuelBurnL` (`engine/machinery.ts:1627`) is the single burn authority.

### Maintenance — `schedule_maintenance`

- Handler `machinery.ts:1739`: rejects unknown machine (`UNKNOWN_MACHINE`), already-scheduled (`MAINTENANCE_ALREADY_SCHEDULED`), and not-due (`SERVICE_NOT_DUE`) where due is `machineServiceOverdue` or `odometerKm >= MACHINE_SERVICE_DISTANCE_KM`; then stamps `maintenanceScheduled: true`.
- Execution: `createMachinerySystem` (`engine/machinery-system.ts:266`) calls `runScheduledMaintenance` (`:725`, definition `:2829`) which also auto-services any overdue machine. It charges `machineMaintenanceCostCents`, heals to 100 via `repairMachine`, resets `lastServiceEngineHours`/`odometerKm`, and when cash is short clears the flag and emits `MAINTENANCE_DEFERRED` (no partial posting). A `SERVICE_DUE` notice names `schedule_maintenance`.
- So maintenance does execute at Night, and it is not opt-in: an overdue machine is serviced automatically.

### Repair — `repair_machine` and `manage_shop`

- `repair_machine` (hand-written schema, `machineId`, `conditionGain`, `express`) quotes the engine-computed cost, sets downtime (`readyTick`, `outOfService`), express +50 % / one day shorter, yard-vs-dealer vendor gates (skill gate, half cash, parts on hand) — see `machinery-repair.ts:57-120` and `repairDowntimeDays`.
- `manage_shop` (`shop.ts:27-131`):
  - `due`: `maintenanceDue(state)` + `shopAlerts`.
  - `order`: `orderParts` (`engine/shop.ts:...`) with lead time; `UNKNOWN_PRODUCT`/validation on bad part id.
  - `open`: requires `partId in SHOP_PARTS`, then `openRepairJob` (`engine/shop.ts:308`) which enforces one open job per machine (`JOB_ALREADY_OPEN`), `MAX_REPAIR_JOBS` (`RECORD_CAP_EXCEEDED`), bay hours (`CAPACITY_EXCEEDED`), at least one part on hand (`INSUFFICIENT_INVENTORY`), and cash (`INSUFFICIENT_FUNDS`); it debits the quote, consumes the part, stamps `outOfService`, `readyTick` and `workshopJobId`.
  - `complete`: `completeRepairJob` (`engine/shop.ts:434`) refuses `NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY` (before `readyDay`), keeps the machine down until the last open job completes, and applies `repairMachine` condition gain plus `lastServiceEngineHours`/`odometerKm` reset for service jobs.
  - `upgrade`: bounded `upgradeShopBayHours`; `status`: parts, jobs, bay hours and `bayCapacitySource`.
- `createMachinerySystem` nightly pass also calls `applyMachineWear` (`engine/machinery.ts:252`, with `COLD_WEAR_MULTIPLIER = 4` at `:154`) and `machineFuelBurnL` when the farm's own machines run.

## Critical wiring result for this persona

`acceptCustomJob` never binds the operator's own fleet: `customJobFieldEffect` (`engine/custom-job-market.ts:220`) books an *external* contractor crew and constructs the work order with `machineId: null, operatorId: null` (`:291-292`). No `applyMachineWear`, `machineFuelBurnL`, `repair_machine`, or `schedule_maintenance` cost is ever incurred by a custom job. Conversely, every capital item a custom-hire operator buys or leases is invisible to the service revenue loop.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | six tools, one registration each, upright domain/phase |
| Reachable | pass | no availability/prerequisite gate blocks a fresh farm |
| Executed | pass | handlers route to engine authorities; Night callers exist for maintenance (`runScheduledMaintenance`) and lease payments (`obligations-night`) |
| Effective | **fail for the persona** | capital state never feeds `acceptCustomJob`; no fuel/wear/repair cost is posted for custom work |
| Observable and recoverable | pass | `get_machinery_status`, `manage_shop due/status`, notices for service due/deferred/completed; specific rejection codes |
| Settled and durable | pass | asset + ledger + tax basis via `buyMachine`/`recordPurchaseBasis`; lease payments settled at Night; repossessed at expiry |
| Repeatable and economical | not established | source arithmetic only; no runtime probe |

## Stage findings

- **F26-06 (High)** — The custom-hire revenue loop is decoupled from the operator's fleet: `customJobFieldEffect` hires regional contractor capacity (`bookContractor`) and creates a machine-less work order (`machineId: null`), so a bought/leased machine, its fuel, maintenance and repair costs never enter a custom job. The persona's entire capital stage cannot feed its revenue stage, and machinery purchase can never be repaid by custom work.
- **F26-07 (Low)** — `buy_machine` has no `LEAD_TIME_EXCEEDS_HORIZON` guard equivalent to `lease_machine` (`machinery.ts:~1875`); a new machine ordered late in the 365-day run can be charged for equipment that arrives after the horizon. (Source-verified asymmetry; no probe.)
- **F26-08 (Low)** — `schedule_maintenance` is `E` only while `manage_shop open` (a `service` job via `openRepairJob`) is `M/A/E`; the same service is reachable through two tool surfaces with different phase windows and two different downtime/cost paths (flat Night service vs bay-gated shop job).

