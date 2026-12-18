# Stage 9 — Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup` provider-visible with explicit codes |
| Reachable | PASS | covered-shed, cash and busy-order gates disclose enabling tools |
| Executed | PASS | night pass applies lay-up, cold exposure, cold-start risk and reversal |
| Effective | PASS | 8,500c posted once; condition loss capped per night and now per year; freeze+summer-diesel risk 0.25 |
| Observable and recoverable | PASS | `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`; `PREVIEW_ONLY` |
| Settled and durable | PASS | one ledger line; `withRecomputedResale`; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `lay_up_machine { machineId, structureId?, daysUntilFreeze?, fuelLitres?, dry_run? }` (`tools/registry/machinery-logistics.ts#layUpToolEntry`), `unlay_machine`, `draw_machine_from_layup`.
- **Registration/availability:** registry + `availableToolsForState` phase `M/A/E`; COMMON-08 resolved.
- **Handler:** `lay_up_machine` checks already-laid, covered shed (`coveredShedForLayUp`), failed/full shed, catalog existence, cash ≥`MACHINE_LAY_UP_COST_CENTS`, busy order, dry run; posts one `repairs` debit/`cash` credit 8,500c; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`; clears `layUpRequested` so Night cannot re-charge.
- **Effective math (symbols):** `coldStartFailureRisk(winterDiesel, freezing)` = `0` if not freezing, `COLD_START_UPSET_PCT = 0.25` for summer diesel in a freeze; `machineColdExposureLossPct(temperature, risk)` = `min(8, severity × (4 + risk×16))`; night decay `max(0.1, 1/(1+0.25×exposureCount))`; **`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`** enforced in `applyMachineColdExposure`.
- **Scheduler/Night caller:** `createMachinerySystem` night pass runs `applyMachineLayUp` and `applyMachineColdExposure`; `machineCapabilityVerdict` blocks a laid-up unit from binding with `unlay_machine`.
- **Persisted state/invariants:** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `coldExposureCount`, `lastColdExposureYearIndex`, `coldStartRiskPct`; post-call invariants.
- **Observation/alert:** `get_machinery_status#laidUp`, `#layUpYearIndex`, `#coldStartRiskPct`, `#coldExposureApplicable`, `#setupHint`; `MACHINE_LAID_UP`, `NOTICE-COLD-EXPOSURE`.
- **Ledger/NAV:** 8,500c once; exposure condition loss via `withRecomputedResale` → NAV.
- **Symbols:** `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`; `engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`; `engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.

## Entity-specific checks

- A trailed lifter has no onboard fuel but is `winterExposureEligible: true`, so it takes cold-soak condition loss without a fuel-start risk; `get_machinery_status` publishes `coldExposureApplicable` and a lay-up hint.
- Un-lay and `draw_machine_from_layup` are real non-destructive reversals; a laid-up harvester cannot be hitched without `unlay_machine`.
- The prior "no annual cap" finding is resolved in current source (6-night cap).

## Resolved since prior audit

COMMON-08 and PH-COLD-CAP resolved; see [findings-and-fixes.md](findings-and-fixes.md).

## Findings

No stage-specific finding. Back to the [index](README.md).
