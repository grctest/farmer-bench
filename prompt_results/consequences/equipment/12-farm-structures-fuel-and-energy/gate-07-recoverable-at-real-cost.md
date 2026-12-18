# Gate 7 - Recoverable at real cost

Repair/rebuild, protection, cleanup, refuel and generator service must be
reachable, bounded and charged once without erasing history.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_structure` (machinery, M/A/E, optional `structureId`, `conditionGain`), `repair_infrastructure_asset` (`assetId`, optional `work_order_id`), `protect_flood_assets`, `respond_to_incident`, `refuel`, `refuel_generator`, `manage_greenhouse action=service`, `service_automation`, `retire_enterprise`. [source-verified] |
| Registration/availability predicate | Entries registered as gate 1. `repair_structure` requires `structure.constructReady === true`, a completed `construct` order with `effectData.kind === 'construct_structure'` and matching `structureId`, the same order id as `structure.lastConstructWorkOrderId`, a delivered/grounded-free/not-laid-up construct machine, and catalog `construct` capability. The opening fleet has no construct-capable machine (`catalog/data/equipment.json#starting_fleet`, committed-artifact), so the first repair needs a purchased loader. [source-verified + committed-artifact] |
| Handler | `machinery-repair.ts#repairStructureToolEntries`; `infrastructure.ts#infrastructureToolEntries`; `emergency-response.ts#respondToIncident`; `machinery-logistics.ts#refuelToolEntry`; `greenhouse.ts#greenhouseToolEntries`. [source-verified] |
| Engine mutation | Construct completion restores `CONSTRUCT_CONDITION_GAIN_PCT` (10) and clears a linked failed storage at 100 (`applyStructureConstruction`); `repair_structure` restores up to `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (25) at cost `max(1, round(fullBasis * gain / 100))`, sets `constructReady: false`, scales `stormDamagePct` and clears it only at 100; `repair_infrastructure_asset` restores condition 100 and clears `failed`, posting the recorded `repairCostCents` (or 0 when routed through a construct order); `protectAssetsFromFlood` stamps protection; `respondToIncident` posts each action once; `serviceGreenhouseClimate` clears the fault for 2,500c; `retireDiversifiedEnterprise` discharges decommission payables once. [source-verified] |
| Scheduler/Night caller | Completion pass in `crop-operations.ts` (construct effect), `machinery-system.ts#completeReadyRepairs`, `emergency-response.ts#advanceIncidentsNight`, `greenhouse-climate.ts#advanceGreenhouseNight`. [source-verified] |
| Persisted state | Repair lowers cost basis never below the stable full-condition basis (`assetFullConditionValueCents`); history stamps (`stormDamagePct`, `cause`, `lastStormDamageDay`, `failedYearIndex`, incident action records, ledger once keys) are retained. [source-verified] |
| Observation/alert | Repair receipts (`condition`, `costCents`), `STRUCTURE_CONSTRUCTED`, `INFRASTRUCTURE_CONSTRUCTED`, `NON_CROP_CLAIM_PAID`, `GREENHOUSE_FAULT...`. [source-verified] |
| Recovery action | The matrix above; `protect_flood_assets` costs 25,000c outside a flood window and 0c inside one. [source-verified] |
| Buyer/disposal gate | Post-repair sale prices the restored condition; lien and in-use gates still apply. [source-verified] |
| Ledger/NAV settlement | `repair_structure` posts `repairs`/`cash` via `applyEffects`; infrastructure repair posts `repairs`/`cash`; incident actions `repairs`/`cash` once per action; generator refuel `fuel_expense`/`cash`; greenhouse service `repairs`/`cash`; decommission discharge `accounts_payable`/`cash`. [source-verified] |
| Exact source symbol | `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`; `src/farmbench/engine/machinery.ts#assetFullConditionValueCents`; `fuel-pricing.ts#postFuelTankLeakCostOnce`; `emergency-response.ts#incidentResponseOnceKey`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Bounded and once-only: construct repair is bounded to 10 points per order and
25 per paid repair, cash posts once per action/order, and history stamps are
retained. Gaps:

- `fuelTankLeakSettlement.restoredLitres` is computed but never applied to
  the lot, so the paid cleanup does not restore the leaked quantity the
  comment and `lat.md/machinery-labor.md` promise (F-12-01).
- `fuel_tank`, `water_system` and `perimeter_fence` cannot be rebuilt at all
  after sale, and a sold hopper/flower cooler leaves its linked infrastructure
  asset behind, so rebuilding refuses or throws (F-12-08).
- `power_outage` action `start_generator` posts 1,800c but does not add
  generator capacity, fuel or transfer state; `check_cold_chain` instead marks
  every structure as a cold store permanently (F-12-02).
