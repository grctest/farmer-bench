# Winter lay-up and cold start.

## Scope

Verify `applyMachineLayUp` charges 8500¢ and changes stored state so the cutter cannot be hitched without an activation path. Check `machineColdExposureLossPct` caps exposure at 8% per night, decaying with each additional exposure night and `coldStartFailureRisk` applies the 0.25 summer-diesel-in-freeze penalty. Confirm un-lay-up and cold-start retry are real non-destructive transitions.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** Lay-up costs 8,500¢ through one ledger posting, blocks binding until an un-lay-up path, and cold exposure / cold-start risk are bounded and recoverable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Lay-up cost 8,500¢ | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` = 8_500; tool `src/farmbench/tools/registry/machinery-logistics.ts` `lay_up_machine` posts `repairs`/`cash` once via `postLedgerEntry` | source-verified | One 8,500¢ line |
| Lay-up requires cover | `lay_up_machine`: `coveredShedForLayUp` → `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`; checks cash (`INSUFFICIENT_FUNDS`), busy (`MACHINE_BUSY`), already laid up (`ALREADY_LAID_UP`), `dry_run` preview | source-verified | Explicit non-destructive codes |
| Stored state blocks hitching | `lay_up_machine` stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay`; `machineCapabilityVerdict` → `MACHINE_LAID_UP` (`enablingTool: unlay_machine`) | source-verified | Cannot be bound while laid up |
| Night auto lay-up | `applyMachineLayUp` in `createMachinerySystem` (Night, freezing season) posts the same 8,500¢ and skips when no covered shed (notice `NO_COVERED_SHED`) | source-verified | Live Night caller |
| Un-lay-up / draw path | `unlay_machine` and `draw_machine_from_layup` tools in `machinery-logistics.ts`; `MACHINE_LAID_UP` code listed | source-verified | Real transition |
| Cold exposure cap 8%/night, decaying | `#machineColdExposureLossPct`: `min(8, severity × (4 + coldStartRisk×16))`; `applyMachineColdExposure` multiplies by `max(0.1, 1/(1 + exposureCount×0.25))`, caps at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6) nights/year; laid-up covered machines exempt | source-verified | Bounded and decaying |
| Summer diesel in freeze penalty 0.25 | `#COLD_START_UPSET_PCT` = 0.25; `#coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 when freezing & not winter diesel | source-verified | Applied on tick and capability gate |
| Cold-start refusal | `machineCapabilityVerdict`: `COLD_START_REFUSED` (`enablingTool: refuel`); alert at ≥25% (`observe-alerts.ts` `machine:cold_start:`), `coldStartRiskPct` published by `get_machinery_status` | source-verified | Non-destructive refusal |
| Retry is real | `refuel` with `winter` grade stamps `winterDiesel: true` and clears `coldStartRiskPct` | source-verified | Retry budget |

## Full trace

- Public tools: `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `refuel`, `get_machinery_status`.
- Registration: `layUpToolEntry`, unlay/draw entries in `machinery-logistics.ts` → `machineryToolEntries`.
- Handler → engine: `postLedgerEntry`; stamps lay-up fields; Night `applyMachineLayUp`, `applyMachineColdExposure`.
- Scheduler/Night: `createMachinerySystem` Night block calls lay-up then cold exposure; `machineCapabilityVerdict` refuses.
- Persisted state: `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`.
- Observation/alert: `NO_COVERED_SHED`, `MACHINE_COLD_EXPOSURE`, `machine:cold_start:*`, `machine:laid_up:*`.
- Ledger/NAV: 8,500¢ `repairs` debit / `cash` credit; no condition gain recorded for lay-up itself.

## Notes

- `lay_up_machine` is a provider-visible tool (post-remediation) with explicit refusal codes; this matches the prompt's requirement for a real activation path.
