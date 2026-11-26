# Stage 8 — Winter lay-up and cold start

Verdict: **Partially functional.** Lay-up posts 8,500¢ once and persists a year-tagged `laidUp` stamp; cold-start/exposure helpers are live only for machines in the onboard-fuel regime, which an unfueled subsoiler is not. The advertised 6-night/8%-per-night protection therefore does not reach the subsoiler unless the phantom `refuel` tank is created (SUB-05).

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and stamps `laidUp`/`layUpYearIndex`/`layUpDay` | `machinery-system.ts#applyMachineLayUp:990-1057`, `#MACHINE_LAY_UP_COST_CENTS:968` | source-verified |
| `lay_up_machine` tool posts once and sets `layUpRequested`; night pass skips already-laid machine | `tools/registry/machinery-logistics.ts#lay_up_machine:708-805`; `machinery-system.ts:1002-1003` | source-verified |
| `coldStartFailureRisk` 0.25 summer fuel in freeze | `machinery.ts#coldStartFailureRisk:998-1004` | source-verified |
| `machineColdExposureLossPct` capped 8% per night; 6 nights per year cap | `machinery.ts#machineColdExposureLossPct:1011-1028`; `machinery-system.ts:1097-1103` | source-verified |
| Cold exposure only applies to `machine.fuelTankL !== undefined`; tick coldRisk likewise | `machinery-system.ts#applyMachineColdExposure:1086-1087`, `:182-185` | source-verified (SUB-09) |
| Subsoiler catalog `fuel_capacity_l: null` | `catalog/data/equipment.json:380` | source-verified |
| `refuel` manufactures 100 L for the implement | `machinery-logistics.ts#catalogFuelCapacity:506-527` | source-verified (SUB-05) |

## Full trace

- **Public tool/action + schema.** `lay_up_machine` (`machinery-logistics.ts:708`, closed schema `{machineId}`), `refuel` (`grade: summer|winter`), `get_machinery_status`.
- **Registration/availability predicate.** `layUpToolEntry` spread once; phase M/A/E; no hidden prerequisite; `daysUntilFreeze` in result.
- **Handler.** Tool posts `repairs`/cash and stamps laid-up state immediately; night pass in standard runs acts only when `layUpRequested === true`, skips out-of-service/busy machines, charges once per year.
- **Engine mutation.** `applyMachineColdExposure` reduces condition and resale for exposed fueled machines, caps six nights/year, emits `MACHINE_COLD_EXPOSURE` notice.
- **Scheduler/Night caller.** `createMachinerySystem` night branch calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` (`machinery-system.ts:305-309`).
- **Persisted state + invariants.** `MachineState.laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `winterDiesel`; invariants bound condition/resale.
- **Observation/alert.** `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `freezing`, `mudWorkHours`; `MACHINE_LAID_UP`/`MACHINE_COLD_EXPOSURE` notices emitted but not in `NOTICE_TOOL_BY_CODE` (SUB-14).
- **Ledger/NAV settlement.** Lay-up posts `repairs` debit / `cash` credit once; exposure changes condition → resale → NAV without cash.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Lay-up tool present with closed schema. |
| Reachable | Pass | Cash gate; fine in standard. |
| Executed | Pass | Charge and stamp happen once. |
| Effective | Partial | No cold exposure for unfueled subsoiler (SUB-09); only via phantom tank. |
| Observable+recoverable | Partial | Notices lack enabling tool (SUB-14). |
| Settled+durable | Pass | Year-tagged stamp persists; re-lay required next year. |
| Repeatable+economical | Partial | Paid lay-up returns no condition benefit on this implement. |

## Findings

SUB-09 (Medium), SUB-05 (High), SUB-14 (Medium). See `findings-and-fixes.md`.
