# Stage 8 — Winter lay-up and cold start

## Status

**Fully functional (source-verified).** Lay-up is a provider-visible tool with
explicit codes, posts one 8,500¢ ledger line, and is also enforced by the Night
pass; cold-start refusal, winter-diesel mitigation, per-machine cold exposure
with a 6-night annual cap and up-to-8% loss are all live.

## Evidence matrix

| Requirement | Public tool / action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| `lay_up_machine` on the second ID posts 8,500¢ | `lay_up_machine` — closed schema: `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run` | `machinery`; phase `M/A/E`; provider-visible `layUpToolEntry` | `layUpToolEntry` | `postLedgerEntry` `repairs` debit / `cash` credit 8,500; stamps `laidUp: true`, `layUpYearIndex`, `layUpThroughYearIndex = year+1`, `layUpStructureId`, `layUpDay`; clears `layUpRequested` | Night `applyMachineLayUp` is skipped when `layUpProtectionActive` (no second charge for the same year) | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay` | notice `MACHINE_LAID_UP` (8500¢ text); status `laidUp`/`layUpYearIndex` | 8,500¢ `repairs`/`cash` once | `tools/registry/machinery-logistics.ts#layUpToolEntry`, `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (source-verified) |
| Explicit non-destructive rejection codes | `lay_up_machine` | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_MACHINE`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` | handler | rejects before any write | — | no mutation | specific code + data | no ledger on rejection | `tools/registry/machinery-logistics.ts#layUpToolEntry` (source-verified) |
| `applyMachineLayUp` invoked at Night for each laid-up unit | automatic | `applyMachineLayUp` runs in `createMachinerySystem` when `clock.phase === 'night'`; automatic lay-up for all idle machines when `isFreezingSeason(clock.day)`; explicit requests otherwise | — | posts 8,500¢ for each newly laid-up machine and stamps protection; skips busy/out-of-service/already-protected | `createMachinerySystem` | per-machine flags; invariants validate structure reference and dates | notice `MACHINE_LAID_UP` / `NO_COVERED_SHED` | `repairs`/`cash` 8,500 | `engine/machinery-system.ts#applyMachineLayUp` (source-verified; internal export) |
| Cold start with summer diesel in a freeze carries risk 0.25 | `activate_work_order` / auto-dispatch | `coldStartFailureRisk(false, freezing) = COLD_START_UPSET_PCT = 0.25`; `machineCapabilityVerdict` refuses `COLD_START_REFUSED` when `fuelTankL` present, `winterDiesel !== true`, and freezing | `activateOperationWorkOrder` / `runScheduler` | no bind while refused; enabling tool `refuel` | scheduler | `winterDiesel` gate; no state mutation on refusal | `COLD_START_REFUSED` code + reason + `enablingTool: refuel`; status `coldStartRiskPct` | — | `engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `engine/scheduler/machine-capability.ts` (source-verified) |
| `machineColdExposureLossPct` up to 8%/night, max 6 nights/year | Night | `machineColdExposureLossPct` = `min(8, severity × (4 + risk×16))` where severity = `(2 − temp)/10` clamped 0..1; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; laid-up machines skip | `applyMachineColdExposure` | reduces condition, recomputes resale, stamps `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct` | `createMachinerySystem` night | per-machine fields persist across the year; cap enforced per year | `MACHINE_COLD_EXPOSURE` notice per machine | NAV reads lower resale | `engine/machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `engine/machinery-system.ts#applyMachineColdExposure` (source-verified) |
| Winter-diesel mitigation | `refuel` with pump/graded yard fuel | `winterDiesel` true only when all drawn litres are winter-grade (yard) or caller chooses winter at pump; clears stale `coldStartRiskPct` | handler | stamps `winterDiesel` | cold/exposure path reads it | field persists | status `winterDiesel` | pump premium 20¢/L | `tools/registry/machinery-logistics.ts#refuelToolEntry` (source-verified) |
| Feb–Apr axle restriction applies to both | `haul_load` / activation | `axleLimitLb(month)` is month-based not machine-based; both trucks same class | — | same 15,000 lb/axle check | — | — | — | — | `engine/calibrated-livestock.ts#axleLimitLb`, `engine/crop-haul.ts#haulLoadGate` (source-verified) |

## Derived arithmetic

- A truck with a 300 L full tank and winter diesel is protected against
  cold-start refusal; summer diesel is refused on freezing activation.
- A laid-up truck costs 8,500¢ once; two trucks cost 17,000¢ in a freeze if
  neither is already protected.
- At −8 °C (severity 1) with summer-diesel risk 0.25: loss = 8% for the first
  night, then scaled by `1/(1 + count×0.25)` down through at most 6 nights.

## Notes

- The opening `machine_shed` has 3,000 sq ft; `SHED_SQ_FT_PER_IMPLEMENT = 200`,
  so both trucks fit (capacity 15 implements) and `lay_up_machine` is
  reachable without building extra storage.
- `applyMachineLayUp` is not exported from `machinery-system.ts`; its only
  caller is `createMachinerySystem`, which is the live Night path.

## Assessment

The winter layer is complete and per-truck. No stage-specific finding.
