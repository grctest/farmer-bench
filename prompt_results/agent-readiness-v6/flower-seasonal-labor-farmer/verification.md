# Verification — flower seasonal-labor audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Designated `lat.md/*.md` + root docs read (**source-verified** / **committed-artifact**). Source symbol searches for prompt section-4 symbols: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `TOOL_ARG_KEYS_BY_NAME`, `invokeTool`, `laborToolEntries`, `hireWorker`, `seasonalCrewDemand`, `isPeakHirePhase`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents`, `onboardingHoursFactorForWorker`, `ONBOARDING_PEAK_PHASES`, `workforceToolEntries`, `workerSkillFactor`, `setStandingDuty`, `reserveHoursForState`, `createLaborSystem`, `bindRunnableCropWorkOrder`, `applyCropWorkOrderCompletion`, `laborTrainingToolEntries`, `laborPerformanceToolEntries`, `trainWorker`, `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, `resignationRisk`, `evaluateWorkSafety`, `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor`, `advanceLabourComplianceNight`, `ownerExposureHazard`, `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`, `directCapacityRemaining`, `buyerStandingBlock`, `settledLotPriceCents`, `crewPayRampProjection`, `postLedgerEntry`, `scoreFarmRun`, `assertStandingDutiesState`, `FLORIST_PROGRAMME_ID` — all **source-verified** (catalog/api-manifest reads marked **committed-artifact**).

## Not done

No `bun test`, check chain, CLI/scripted driver, fixed-seed probe (no authorization), or live provider. Runtime claims **not runtime-probed**; no runtime success asserted. No files outside the eight assigned folders modified.

## Evidence-class legend

**source-verified** = current `src/`/`lat.md/` read on 2026-11-28; **committed-artifact** = checked-in catalog/CHANGELOG/api-manifest; **runtime-probed** = unused; **historical** = prior report as lead only.

## Finding-status changes versus prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| AUD-03 sell_direct ignores standing block | **FIXED** — `buyerStandingBlock` at `market-channels.ts:359` | source-verified |
| Prompt premise "no flower enterprise" | **superseded** | source-verified / committed-artifact |
| AUD-02 flowering heat no flower branch | still open | source-verified |
| SL-04 no flower cutting task/per-cut charge | still open | source-verified |
| SL-05 no florist delivery commitment | still open | source-verified |
| SL-06 no cull outlet (new) | open | source-verified |

`lat check` not run: no `lat.md/` changes made by this audit.
