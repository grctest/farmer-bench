# Stage 9 — Interaction with storage/handling (`grain_truck_25t`)

Verdict: **Partially functional**. The truck is a real link between field, bin and elevator: `storageCapacityAvailable` gates over-full bins, `applyHaulWorkOrder` moves the lot, dryer/wet-holding quality reaches persisted lots and elevator settlement prices the delivered ticket. The advertised contractor-haul fallback charges cash without moving grain.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `storageCapacityAvailable` gates intake; `bin_entry` validation | Confirmed | source-verified | `engine/storage-logistics.ts:229-235`; `tools/registry/storage.ts:711-717,1128-1160` | Executed |
| `loadGrainHandlingCatalog` resolves profiles; `safeStorageMoisture` applies on arrival | Confirmed | source-verified | `catalog/grain-handling.ts:84-119`; `engine/drying.ts:68-77`; `tools/registry/storage.ts:888-945` | Executed |
| Dryer 500 bu/h, 0.02 gal/bu/point, heat damage above 60 °C reaches lot quality | Confirmed | source-verified | `engine/drying.ts:42,48,470-514,767-781`; `tools/registry/storage.ts:1290` | Effective |
| Bin/silo spoilage 0.25 each and wet holding advance on Night | Confirmed | source-verified | `engine/storage-logistics.ts:263-321,595-655`; `engine/market-system.ts:233,336` | Effective |
| `haul_load` moves the lot to elevator via `applyHaulWorkOrder`; `settle_elevator` gates `NOT_AT_ELEVATOR` | Confirmed | source-verified | `tools/registry/logistics.ts:617-852,980-990`; `engine/crop-haul.ts:24-109` | Effective |
| `hire_contractor hauling/trucking` is a genuine fallback moving grain | **Gap (GT-006)** | source-verified | `tools/registry/machinery.ts:1224-1407` (no `applyHaulWorkOrder` call) | Effective |

## Full trace

**Public tool / action + exact schema.** `haul_load` / `schedule_delivery` / `settle_elevator` (`tools/registry/logistics.ts:617,853,934`), `store_grain` / `bin_entry` / dryer tools (`tools/registry/storage.ts`), `hire_contractor` (`tools/registry/machinery.ts:888-...`; generated schema admits `service`, `operation`, `fieldId`/`field_id`, `acres`, `startDay`/`start_day`, `bookOnly`, `grade`).

**Registration / availability predicate.** `logisticsToolEntries` at `logistics.ts:615` and `machineryToolEntries` at `machinery.ts:180`; `hire_contractor` is additionally gated by `externalLaborAllowed(state)` in `availableToolsForState` (`tools/registry.ts:510-512`) — so the fallback is unavailable when external labour is disallowed.

**Handler → engine mutation.** `applyHaulWorkOrder` (`engine/crop-haul.ts:24-109`) is the single writer for delivered grain: it checks the source lot quantity, posts the 3¢/bu handling fee, decrements source quantity/value, mints `L-<order>-ELEV` with moisture/test-weight/grade/drying provenance, increments `elevator.tickets` and sets `buyerId`. `settle_elevator` (`logistics.ts:942-1085`) rejects lots not at the elevator (`:980-990`), checks lien and buyer standing, derives price from market plus engine-ranked buyer terms (`:1023-1041`), ignores caller price on the live path (`:1033-1041`), applies the queue gate (`:1057-1079`) and settles through `buildSettlementTicket`. `storageCapacityAvailable` and `safeStorageMoisture` gate bin writes; `planDryerBatch`/`estimateDrying` and `heatDamageShare` update lot quality. `hire_contractor` with `service:'hauling'|'trucking'` maps to operation `haul` (`:1224-1235`), books capacity, posts `contractor_expense`/`cash`, optionally applies wear/fuel to the first serviceable machine (`:1330-1368`) and appends a `status:'complete'` work order with **no `effectData`** (`:1369-1406`) — no lot is moved.

**Scheduler / Night caller.** `applyHaulWorkOrder` runs from the scheduler completion path (`engine/scheduler/index.ts:1548-1552` → `recordCompletedWorkOrder`); wet-holding clocks advance in `engine/market-system.ts:233,336`; `hire_contractor` immediately appends its completed contractor order without a scheduler pass, so no grain movement can follow.

**Persisted state + invariants.** Delivered lot uses `ELEVATOR_RECEIVING_STRUCTURE_ID` (`crop-haul.ts:8,70`); `storageStructureId` is the settlement gate; work-order `effectData.kind:'haul_grain'` coupling at `invariants-foundation.ts:705-809`; lot quantity/value safe-integer sweep at `invariants.ts:896-903`; contractor booking seams bounded at `invariants-extra.ts`.

**Observation / alert.** `haul_load.data` exposes `dest`, `queuedBu`, `queueWaitHours`, `acceptedBu`, `deferredBu`, `rankedDestinations` (`logistics.ts:815-847`); `SLOT_FULL` returns `nextAvailableDay` (`:902-912`); `NOT_AT_ELEVATOR` names `haul_load` as enabling tool (`:980-990`).

**Ledger / NAV settlement.** Freight (`marketing`/`cash`), handling (`storage`/`cash`), drying and settlement ticket all post once; delivered lot value enters inventory NAV; contractor hauling posts only `contractor_expense`/`cash` (+ optional `fuel`/`cash`), with no grain value flow.

**Exact source symbols.** `tools/registry/logistics.ts:617-852,853-932,934-1085`; `engine/crop-haul.ts:24-109`; `engine/storage-logistics.ts:229-235,263-321,595-655`; `engine/drying.ts:42,48,68-77,470-514,767-781`; `catalog/grain-handling.ts:84-119`; `tools/registry/storage.ts:711-717,888-945,1128-1160,1290`; `tools/registry/machinery.ts:888-1407`; `engine/market-system.ts:233,336`; `tools/registry.ts:498-517`.

**Evidence class.** `source-verified` except catalog-driven handling data (`committed-artifact`). No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ (contractor gated by `externalLaborAllowed`) · Executed ✓ · Effective ~ (contractor fallback dead) · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
