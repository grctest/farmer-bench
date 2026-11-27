# Stage 5 — Field conditions, wear and fuel (`skid_loader_blade`)

**Stage verdict:** Partially functional. Mud/frost/forced-site wear and grounding are live for the attachment; the advertised 5 L/h / 70 L fuel debit does not exist for this entity (SLBLADE-001). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyMachineWear` mutates condition/hours/resale | `engine/machinery.ts#applyMachineWear:232-255`, `#withRecomputedResale:453-466` | source-verified | Effective | Pass |
| Mud 2.5x / frost 1.6x / forced 1.5x multipliers | `engine/machinery.ts:132-148`, `#weatherWearMultiplier:152-175` | source-verified | Effective | Pass |
| `machineGrounded` / `GROUNDED_CONDITION = 40` | `engine/machinery.ts:509`, `:578-580`; `machine-capability.ts:145-157` | source-verified | Executed | Pass |
| Terrain fuel uplift and reserve logic exist | `engine/machinery.ts#terrainFuelUplift:178-197`, `#fuelBurnAgainstReserve:1221-1241` | source-verified | Effective | Pass as helpers |
| 5 L/h from loader 70 L tank debited to this attachment | `catalog/data/equipment.json:466-491` (null/null); `tools/registry/machinery.ts:1231-1239` (irrigation-only tank); `engine/machinery-system.ts#workOrderFuelBurnL:654-693` (zero branch) | source-verified | Effective | Fail — SLBLADE-001 |

## Full trace

- **Public tool / schema:** no direct wear tool; work orders (`start_work_order`, `activate_work_order`) and `get_machinery_status` expose the resulting condition/mud hours.
- **Availability / execution:** `machineCapabilityVerdict` re-validates condition/service/fuel at activation and every tick (`scheduler/index.ts:883,1033`).
- **Engine mutation:** `createMachinerySystem` (`engine/machinery-system.ts:320-401`) applies `applyMachineWear` to every operating machine, rolls `breakdownHazard`, draws tank fuel when `fuelTankL !== undefined`; `scheduler/index.ts#postWorkOrderCosts:1671-1752` posts wear at 100¢/hour and fuel only when `burnLitres > 0`.
- **Scheduler/Night:** wear is deferred from completion ticks to the machinery Night pass; scheduler sees final progress hours.
- **State / invariants / observation:** `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`; alerts `machine:mud` and `machine:condition_service` in `engine/observe-alerts.ts:1056-1080`.
- **Ledger / NAV:** `withRecomputedResale` keeps NAV consistent with condition; `fuel`/`repairs` debits and `cash`/`inventory` credits from `postWorkOrderCosts`.
- **Repeatability:** wear accumulates monotonically until service/repair; cold-exposure loss is once per day/year (`machinery-system.ts:1601-1675`).

## Finding references

- SLBLADE-001 (High), SLBLADE-006 (Medium).
