# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** `lay_up_machine` persists an off-season state and charges 8,500¢ through a Night pass; cold-exposure loss is capped at 8%/night and 6 nights/year. Two gaps: the planter never enters the fuel regime (no tank) so cold-start/exposure never touch it, and calibration can be performed instantly while laid up or frozen. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢ (`repairs`/`cash`) and stamps `laidUp`, `layUpYearIndex`, `layUpDay` once/year | `src/farmbench/engine/machinery-system.ts:968-1057` (`MACHINE_LAY_UP_COST_CENTS` 968; post 1012-1029; stamp 1030-1041) | source-verified | Executed / Settled |
| Standard ruleset lays up only machines with `layUpRequested` (set by public `lay_up_machine`); realism_v1 automatic | `machinery-system.ts:990-1005`; `tools/registry/machinery-logistics.ts:708-...` `lay_up_machine` | source-verified | Reachable |
| `coldStartFailureRisk` = 0.25 with summer diesel in a freeze, 0 with winter grade | `src/farmbench/engine/machinery.ts:997-1004` | source-verified | Effective |
| `machineColdExposureLossPct` caps at 8% per night | `machinery.ts:1011-1028` (Math.min(8, …)) | source-verified | Effective |
| Exposure capped at 6 nights/year and skipped for laid-up machines | `machinery-system.ts:1091-1103` (`exposureCount >= 6 ? 0 : …`, laid-up skip 1088-1090) | source-verified | Effective |
| Cold exposure only applies to machines in the on-board fuel regime (`fuelTankL !== undefined`); planter catalog tank is null | `machinery-system.ts:1086-1088`, `181-185`; `equipment.json:110` | source-verified | Effective (F-07) |
| Failed cold start / gelling notices | `machinery-system.ts:867-917` `FUEL_GELLING_RISK`; `machinery.ts:876-905` | source-verified | Observable |
| Calibration has no lay-up or freeze guard | `tools/registry/machinery-logistics.ts:50-177` | source-verified | Reachable (F-09) |

## End-to-end trace

1. **Public tool / action + exact schema.** `lay_up_machine` (`tools/registry/machinery-logistics.ts:708-...`), domain `machinery`, action `lay_up_machine`, phase `M/A/E`; `calibrate_equipment` (stage 4); `refuel` (stage 5) sets `winterDiesel` and the tank.
2. **Registration / availability predicate.** `layUpToolEntry` imported into `machineryToolEntries` (`tools/registry/machinery.ts:75`, `1507`) → `TOOL_REGISTRY`; lay-up effect runs at Night (`machinery-system.ts:305-309`).
3. **Handler.** `lay_up_machine.invoke` sets `layUpRequested`; the Night pass charges and stamps only when `layUpRequested===true` (standard), the machine is not laid up for this year, not out of service, and not busy.
4. **Engine mutation.** `applyEffects` posts 8,500¢ once; machine gets `laidUp/layUpYearIndex/layUpDay`; `applyMachineColdExposure` lowers condition/resale for unstored fuel-regime machines.
5. **Scheduler / Night caller.** Both functions run in `createMachinerySystem.run` under `clock.phase==='night'` (`machinery-system.ts:305-309`), inside the canonical tick order.
6. **Persisted state + invariants.** `laidUp`, `layUpYearIndex`, `lastColdExposureYearIndex/Day`, `coldExposureCount` persist on `MachineState`; declared at `machinery.ts:45-54`; no dedicated invariant but value checks apply.
7. **Observation / alert.** `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `freezing`, `setupHint`; notices `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`.
8. **Ledger / NAV settlement.** Lay-up debit posted once; cold exposure reduces condition and recomputes resale → NAV machinery bucket.
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `lay_up_machine` and `refuel` present with correct phase. |
| Reachable | Pass | Explicit opt-in in standard; auto in realism_v1; no hidden state. |
| Executed | Pass | Night pass charges and stamps. |
| Effective | **Partial** | 8%/6-night caps live, but the planter is exempt from the fuel-regime cold seam (F-07). |
| Observable + recoverable | Pass | Lay-up/cold/gelling notices and status fields. |
| Settled + durable | Pass | One 8,500¢ posting; year-stamped state survives boundary. |
| Repeatable + economical | **Partial** | Year guard prevents double lay-up; calibration can be done instantaneously while laid up (F-09). |

**Stage finding links:** F-07 (Medium), F-09 (Medium), F-05 (High, free calibration touch-up).
