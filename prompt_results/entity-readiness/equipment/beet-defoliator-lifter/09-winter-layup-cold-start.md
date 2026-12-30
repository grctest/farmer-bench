# 9. Winter lay-up and cold start

## Scope

`applyMachineLayUp` charges 8,500¢ and changes stored state so the set cannot be hitched without an activation path. `machineColdExposureLossPct` caps exposure at 8% per night, decaying with each additional exposure night; `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty. Un-lay-up and cold-start retry are real non-destructive transitions.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| `lay_up_machine` tool exists and is provider-visible with explicit codes | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` 1529 | source-verified | Pass — explicit non-destructive codes (`NO_COVERED_STORAGE` / `NO_COVERED_SHED`), posts one 8,500¢ line (COMMON-08 resolved) |
| Cost is 8,500¢ and state changes | `applyMachineLayUp` (`engine/machinery-system.ts`) → `{ laidUp: true, layUpYearIndex, shedId }`; ledger `repair`/`cash` 8,500¢ | source-verified | Pass |
| Lay-up requires covered storage | `layUpCoverActive` / `NO_COVERED_SHED` when no shed capacity; explicit refusal with `enablingTool: build_structure` | source-verified | Pass |
| A laid-up set cannot be hitched | `machineCapabilityVerdict` `MACHINE_LAID_UP` with `enablingTool: unlay_machine`; `machineLaidUpForYear` is year-scoped | source-verified | Pass |
| Un-lay-up is a real transition | `unlay_machine` (`machinery-logistics.ts` 1763) and `draw_machine_from_layup` (1896) clear the stamp | source-verified | Pass |
| Cold exposure loss cap | `machineColdExposureLossPct` (`engine/machinery.ts` 1690) = min(8, severity × (4 + coldStartRisk × 16)) | source-verified | Pass — capping at 8% |
| Loss decays with each additional exposure night | `applyMachineColdExposure` (`engine/machinery-system.ts` 2720): `baseLoss × max(0.1, 1 / (1 + count × 0.25))`, annual cap 6 nights, per-year counter | source-verified | Pass |
| Lay-up prevents cold exposure | `applyMachineColdExposure` skips laid-up and out-of-service machines; carries a per-year `coldExposureCount` | source-verified | Pass |
| Cold-start penalty 0.25 | `COLD_START_UPSET_PCT = 0.25` (`engine/machinery.ts` 1660); `coldStartFailureRisk(winterDiesel, freezing)` | source-verified | Pass — summer diesel in a freeze gets the 0.25 penalty; winter diesel in a freeze is exempt |
| Cold-start refusal is specific and disclosed | `machineCapabilityVerdict` `COLD_START_REFUSED` with `enablingTool: refuel` (and the persisted `coldStartRiskPct`) | source-verified | Pass |
| Cold start retry is non-destructive | `machineCapabilityVerdict` is a pure read; the state is not mutated by a refusal | source-verified | Pass |
| Cold exposure is disclosed | `MACHINE_COLD_EXPOSURE` notice each night; `get_machinery_status` exposes `coldStartRiskPct` | source-verified | Pass |

## End-to-end trace

- **Public tool/action**: `lay_up_machine` (`action: 'lay_up'`), `unlay_machine` (`action: 'unlay'`), `draw_machine_from_layup`, `refuel` (winter-diesel switch), `get_machinery_status`.
- **Schema**: `lay_up_machine` requires `machineId`, optional `shedId`; `unlay_machine` requires `machineId`.
- **Handler**: `lay_up_machine` 1529, `unlay_machine` 1763.
- **Engine mutation**: `applyMachineLayUp` (stamp + 8,500¢), `applyMachineColdExposure` (condition loss, `coldStartRiskPct`, `coldExposureCount`), `coldStartFailureRisk` (risk only).
- **Scheduler/Night**: `applyMachineLayUp`, `applyMachineColdExposure` run in `createMachinerySystem` Night; `layUpCoverActive` gates the wear/cold passes.
- **Persisted state**: `machine.laidUp`, `machine.layUpYearIndex`, `machine.coldStartRiskPct`, `machine.coldExposureCount`, `machine.lastColdExposure*`.
- **Observation/alert**: `get_machinery_status` cold/lay-up fields; `MACHINE_COLD_EXPOSURE` notice; `COLD_START_REFUSED` / `MACHINE_LAID_UP` refusal data.
- **Ledger/NAV**: 8,500¢ lay-up debit; cold loss lowers condition and `resaleValueCents`.
- **Invariants**: `assertStateInvariants` after invoke and at tick close.
- **Exact source symbols**: `applyMachineLayUp`, `applyMachineColdExposure`, `machineColdExposureLossPct`, `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `layUpCoverActive`, `lay_up_machine`.

## Verdict

**Fully functional.** Lay-up is a real costed, storage-gated transition, the set cannot be hitched while laid-up without `unlay_machine`, cold exposure is capped and decaying, and the summer-diesel cold-start penalty is enforced as a specific, non-destructive refusal.
