# Stage 2 - Machine readiness

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Handler / engine |
|---|---|---|---|
| `schedule_maintenance` | `E` | `src/farmbench/tools/registry/machinery.ts:1620` | maintenance scheduling |
| `repair_machine` | `M/A/E` | `src/farmbench/tools/registry/machinery-repair.ts:55` | `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays` (`src/farmbench/engine/machinery.ts`) |
| `manage_shop` | `M/A/E` | `src/farmbench/tools/registry/shop.ts:27` | shop jobs/parts |
| `calibrate_equipment` | `M/A/E` | `src/farmbench/tools/registry/machinery-logistics.ts:115` | calibration stamps (`machine.calibrationDays`) |
| `refuel` | `M/A/E` | `machinery-logistics.ts:831` | fuel inventory; `winterDiesel` drives cold-start risk (`machinery.ts:1657-1662`) |

## Traced behavior

- **Wear/breakdown**: `applyMachineWear`, `breakdownHazard`, `rollBreakdown`
  run in the machinery Night system (`src/farmbench/engine/machinery-system.ts`,
  installed by `createMachinerySystem`).
- **Grounded/out-of-service**: `machineGrounded` filters binding
  (`registry-work-order-zones.ts:286-295`); cold-start upset is
  `coldStartFailureRisk` (`machinery.ts:1657-1662`) with
  `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` (`machinery.ts:206,1654`)
  consumed by machinery-system (`:382,455,2666`) and rig-up paths.
- **Parts/downtime**: repair orders carry `partsStatus`, `readyTick`,
  `workshopJobId`; the Night pass `completeReadyRepairs`
  (`machinery-system.ts:272,1071`) clears them when the ready tick elapses, so
  automatic resume is real.
- **Rock damage**: `applyHarvestDowntime` (`harvest.ts:540-566`) sets the same
  seam (`outOfService`, `partsStatus: 'ordered'`, `workshopJobId`), which the
  Night pass clears.
- **Cold start**: freezing weather raises cold-start risk; `winterDiesel` on
  the machine removes the fuel half (`machinery.ts:1657-1662`).

## Verified nuance

`refuel` buys fuel; `winterDiesel` is a machine property, not a fuel grade the
agent selects at refuel time (searched: `winterDiesel` is read from the machine
state in machinery-system and the scheduler). The agent must therefore own or
configure a winter-diesel-capable machine rather than choosing it per refuel -
documented as an observation, not a defect.

## Stage verdict

**Fully functional (source-verified).** Service, repair, parts delay, downtime,
grounding and automatic resume are real and observable, with specific codes
and enabling tools.
