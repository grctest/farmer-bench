# Verification — the seasonal-hiring farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference baseline covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` opt-in where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state via `buildStartingState` (4 phases M/A/E/N; 365 days / 1,460 ticks per year).
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. All behavioral claims are **source-verified**; committed reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt, the current non-test `lat.md/` design map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` and the domain docs named by the prompt), root `README.md` and `CHANGELOG.md`, then re-derived behavior from current `src/`. Every cited symbol was checked for a definition and for callers outside its defining file; a helper with no live caller is reported as a finding, not quoted as an implemented loop.

All prompt-87 cited symbols are present. Live callers: `externalLaborAllowed` (5), `hireMarketPoolSize`/`hireMarketCandidate`/`hireSurgeMultiplier`/`hiringCostCents` (1 each in labor.ts), `onboardingRampDays` (labour-management.ts + hire tool + remaining-days helper), `planChore` (2), `rollTaskAttendance` (4), `workerAvailable` (8), `capacityResourcesForState` (7), `moraleBand` (2), `resignationRisk` (5), `updateWorkerDay` (4), `settleWorkerPay` (1), `createLaborSystem`/`runNightDomainPasses` (labor-system.ts/systems.ts), `payrollPenaltyCents` (4), `payrollPenaltyNight` (finance-system.ts), `workersCompPremiumCents`/`workersCompClaimCents` (labor-system.ts), `setLabourReserve` (labor.ts), `reserveDrawCostCents` (inside resolveNightEmergency), `isOwnerUnavailable` (3), `workerPerformanceReport` (3), `noticeEnablingTool` (observe-views.ts), `assertFoundationSeams` (invariants.ts). Only `resolveNightEmergency` lacks a Night caller (H-01).

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact (e.g. `docs/reference/scripted-year-baseline.json`); dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only arithmetic can establish a defect or an impossibility; it cannot prove a fixed-seed dispatcher path succeeds or that this persona is profitable.
- No persona-pure A/B season exists for this narrow strategy; seed-1 reference profitability does not establish it.
- Intermittent filesystem I/O contention during the audit was handled with retries; any file that could not be re-read is not claimed as verified.

