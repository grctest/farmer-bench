# Stage 8 — Winter lay-up and cold start

Verdict: **Fully functional**. The tool posts 8500¢ once, the Night system honors the opt-in in `standard`, and cold exposure/cold-start risk consume persisted state with a 6-exposure/year cap.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` 8500¢ | Confirmed | source-verified | `tools/registry/machinery-logistics.ts:705-810`; `engine/machinery-system.ts:968` | Executed |
| `applyMachineLayUp` invoked by machinery system at Night | Confirmed | source-verified | `engine/machinery-system.ts:305-309,990-1057` | Executed |
| Cold start with summer diesel in freeze → `coldStartFailureRisk` 0.25 | Confirmed | source-verified | `engine/machinery.ts:998-1004`; `engine/machinery-system.ts:182-185` | Effective |
| `machineColdExposureLossPct` up to 8%/night, at most 6 exposures/year | Confirmed | source-verified | `engine/machinery.ts:1011-1028`; `engine/machinery-system.ts:1098-1118` | Effective |
| Consumes persisted state, not just a notice | Confirmed | source-verified | `machinery-system.ts:1086-1136` writes condition/resale/exposure counters; `MACHINE_COLD_EXPOSURE` notice at `:1124-1134` | Settled |

## Full trace

**Public tool / action + exact schema.** `lay_up_machine` (`tools/registry/machinery-logistics.ts:705-810`, action `lay_up_machine`, phase `M/A/E`) has a hand-written closed schema `{ machineId: string }` (`:714-720`) — one of the few explicit schemas in the machinery group. `refuel grade=winter` is the cold-start mitigation (Stage 5).

**Registration / availability predicate.** `layUpToolEntry` spliced once at `tools/registry/machinery.ts:841` (imported alongside `calibrateToolEntry`/`refuelToolEntry`); no additional predicate.

**Handler → engine mutation.** `lay_up_machine` rejects unknown/already-laid/underfunded (`:724-750`), posts `repairs`/`cash` 8500¢ once (`:751-767`), stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` (`:768-775`) and emits `MACHINE_LAY_UP_NOTICE` (`:785-798`). The Night pass skips machines already laid for the year (`machinery-system.ts:1002-1004`), so no second charge occurs.

**Scheduler / Night caller.** `createMachinerySystem` calls `applyMachineLayUp` and `applyMachineColdExposure` only at Night (`machinery-system.ts:301-309`). `applyMachineLayUp` in `standard` requires `layUpRequested === true` (`:990-1001`); `realism_v1` uses the automatic freeze-season policy (`:991-994`). `applyMachineColdExposure` skips laid-up machines (`:1087-1090`), caps exposures at 6 (`:1102-1103`), and reduces condition/resale (`:1107-1118`).

**Persisted state + invariants.** `layUpRequested`, `laidUp`, `layUpYearIndex`, `layUpDay`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount` declared on `MachineState` (`engine/machinery.ts:45-55`) and validated in the machine seam checks (`invariants-foundation.ts:264-...`).

**Observation / alert.** `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `winterDiesel`, `coldStartRiskPct`, `freezing`, `freezingBasis` (`tools/registry/machinery.ts:262-286`); notices `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK` (`machinery-system.ts:867-917,1042-1054,1124-1134`).

**Ledger / NAV settlement.** 8500¢ posts once to `repairs`/`cash` in the tool (`machinery-logistics.ts:751-767`); cold loss reduces `condition` and recomputes `resaleValueCents` from the stable full-condition basis (`machinery-system.ts:1107-1118`), feeding NAV at `scoring.ts:461-462`.

**Exact source symbols.** `tools/registry/machinery-logistics.ts:705-810`; `engine/machinery-system.ts:301-309,968,990-1136`; `engine/machinery.ts:45-55,998-1028`; `engine/scoring.ts:461-462`.

**Evidence class.** `source-verified` throughout.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable+recoverable ✓ (`lay_up_machine`, winter fuel) · Settled+durable ✓ · Repeatable+economical ✓ (year-indexed seams reset exposure count each year).
