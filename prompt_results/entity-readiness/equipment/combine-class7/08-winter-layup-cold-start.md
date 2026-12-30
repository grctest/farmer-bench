# 08 — Winter lay-up and cold start

**Stage verdict: Fully functional (source-verified).** The 8,500¢ lay-up cost
is posted by the tool and by Night, the cold-start risk is 0.25, exposure loss
scales up to 8%/night and there **is** an annual exposure cap (6 charged nights)
with decay — the prompt's "no annual exposure cap" caveat is stale.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Lay-up cost | `MACHINE_LAY_UP_COST_CENTS = 8_500` posted once as `repairs` debit / `cash` credit | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`; `tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Lay-up tool | `lay_up_machine` provider-visible; explicit non-destructive codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`, `ALREADY_LAID_UP`, `PREVIEW_ONLY`; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` | `tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8) | source-verified |
| Night lay-up | `applyMachineLayUp` runs at Night; automatic in freezing season, or on request, requiring a covered intact shed with space; skips out-of-service/busy machines | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Cold-start risk | `coldStartFailureRisk(winterDiesel, freezing)` → 0 when not freezing or winterised, else `COLD_START_UPSET_PCT = 0.25` | `engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Cold-start refusal | `machineCapabilityVerdict` refuses `COLD_START_REFUSED` (summer diesel in freeze) with `enablingTool: refuel` | `engine/scheduler/machine-capability.ts` | source-verified |
| Consumption | cold risk enters `machineBreakdownProbability` (capped 0.6) and is persisted as `coldStartRiskPct`; exposure writes condition + recomputed resale | `engine/machinery-system.ts` (Night wear pass), `#applyMachineColdExposure` | source-verified |
| Exposure loss | `machineColdExposureLossPct` = up to `min(8, severity × (4 + risk×16))`%/night; decay `max(0.1, 1/(1+count×0.25))`; per machine-night once; skipped when laid up/covered | `engine/machinery.ts#machineColdExposureLossPct`; `engine/machinery-system.ts#applyMachineColdExposure` | source-verified |
| Annual cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `coldExposureCount` resets per crop year | `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`; `engine/machinery-system.ts` line ~2792 | source-verified |
| Observable | status publishes `coldStartRiskPct`, `laidUp`, `layUpDay`, `coldExposureApplicable`; alert names `refuel` / `lay_up_machine`; comparator notice is `settlementInput: false` | `tools/registry/machinery.ts`; `engine/observe-alerts.ts`; `engine/machinery.ts#machineColdExposureComparator` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `lay_up_machine`, `unlay_machine`, `refuel`, `get_machinery_status` |
| Registration | `machinery-logistics.ts#layUpToolEntry` (72.8), `unlay_machine` (order 72.85) |
| Schema | explicit closed inputSchema on `lay_up_machine` (`machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`) |
| Handler | lay-up posts 8,500¢, stamps protection; unlay clears `laidUp` for the year |
| Engine mutation | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldStartRiskPct`, `coldExposureCount`, `condition`, `resaleValueCents` |
| Scheduler / Night | `createMachinerySystem` Night: `applyMachineLayUp` then `applyMachineColdExposure`; scheduler verdict enforces `COLD_START_REFUSED` and `MACHINE_LAID_UP` |
| Persisted state | all lay-up and cold fields on `MachineState`; annual cold counter |
| Observation | `get_machinery_status`; `machine:cold_start` alert; `MACHINE_COLD_EXPOSURE` notice; `MACHINE_LAID_UP` / `NO_COVERED_SHED` notices |
| Ledger / NAV | 8,500¢ `repairs` debit + `cash` credit; cold exposure writes recomputed resale into NAV |
| Invariants | condition 0..100, fuel bounds; `laidUp`/year fields are optional booleans/integers |

## Findings touched

- **CC7-06 (Low)** — prompt's 8,500 is charged by both the tool and Night (each
  path only once per machine-year via `layUpProtectionActive`), documented as
  expected; no double-charge.
- **CC7-03 (Medium)** — cold fields are visible, but grain tank is not.

## Resolved prompt caveat

The prompt's "no annual cold-exposure cap" is **no longer true**: the current
source caps charged nights at 6 per machine-year and decays later nights.

## Runtime

Not probed.

