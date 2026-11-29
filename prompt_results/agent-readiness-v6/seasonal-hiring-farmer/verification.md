# Verification — seasonal-hiring farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `laborToolEntries`, `externalLaborAllowed`, `hireMarketPoolSize`/`Candidate`, `hireSurgeMultiplier`, `hiringCostCents`, `onboardingRampDays`/`Remaining`, `planChore`, `rollTaskAttendance`, `workerAvailable`, `capacityResourcesForState`, `moraleBand`, `resignationRisk`, `updateWorkerDay`, `settleWorkerPay`, `createLaborSystem`, `runNightDomainPasses`, `laborPayrollToolEntries`, `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`, `workersCompPremiumCents`, `workersCompClaimCents`, `payrollPenaltyNight`, `setLabourReserve`, `resolveNightEmergency`, `reserveDrawCostCents`, `isOwnerUnavailable`, `URGENCY_HIRE_PREMIUM_CENTS`, `laborPerformanceToolEntries`, `workerPerformanceReport`, `buildObservation`, `noticeEnablingTool`, `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `assertStateInvariants`, `assertFoundationSeams` — **source-verified**.
- Prior v6 folder used only as **historical** lead.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no operator authorization) — runtime **not runtime-probed**; no runtime success claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/`/`lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in CHANGELOG/reference artifact (dated evidence).
- **runtime-probed** — reserved; not used.
- **historical** — prior report, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| H-01 no Night emergency resolver caller | still open | source-verified |
| H-02 caller reliability/no-show | still open | source-verified (`labor.ts:501-534`) |
| H-03 ramp readout | **RESOLVED — removed** | source-verified (`labour-ramp.ts:67`, `labor.ts:703`) |
| H-04 no reserve readout | still open | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No files outside the eight assigned folders were modified.
