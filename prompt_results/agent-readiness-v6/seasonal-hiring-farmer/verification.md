# Verification — seasonal-hiring farmer

This document records **what was checked, how, and what remains unverifiable**. It is a source-first audit: findings were derived from current `lat.md/` design docs and current `src/farmbench` files before consulting sibling reports; the sibling `crew-development-farmer` and `large-crew-multi-foreman-farmer` findings were used only as historical leads and re-derived at current symbols.

## Constraints honoured

| Constraint | How it was honoured |
|---|---|
| No tests / test commands | No `bun test`, `npm test`, harness, check chain or CI check was run. No source behavior was executed. |
| No live model provider / LLM API | None invoked. |
| No subagents or nested helpers | All reads, greps and writes were performed in this session. |
| No source/config/catalog/lat.md modification | Only the ten report markdown files in `prompt_results/agent-readiness-v6/seasonal-hiring-farmer/` were written. |
| Fixed-seed dispatcher probe | **Skipped.** The operator did not authorize a probe; runtime behavior is explicitly marked **not re-probed**. |
| Write only to the target folder | All deliverables are in `prompt_results/agent-readiness-v6/seasonal-hiring-farmer/`; that folder was created by this run. |

## Evidence basis recorded

| Item | Value | Label |
|---|---|---|
| Seed | `1` (operator example; not executed) | source-verified |
| Ruleset | `rulesetId: 'realism_v1'` default (`run-config.ts:233`), difficulty/configId `standard` (`scenario.ts:769`, `run-provenance.ts:20`); committed baseline `ruleset: standard` | source-verified + committed-artifact |
| Opening scenario | `buildStartingState` baseline: no `state.labour`, no `runConfig`, cash 10,000,000c, operating line 5,000,000c, `crewHint → hire_worker` | source-verified |
| Horizon | 365 days / 4 phases / 1,460 ticks | source-verified |
| Runtime probe | **not re-probed** | operator constraint |

## Design docs read (prompt §1)

Read all non-test Markdown files directly under `lat.md/` (the `lat.md/tests/**` and `lat.md/.cache/**` trees were excluded), plus root `README.md`. Key documents: `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `environmental-systems.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` (via the catalog/domain docs), `lat.md/lat.md`, `provenance-integrity.md`, `simulation.md`, `state-model.md`, `error-model.md`, `runner-internals.md`. Full `CHANGELOG.md` was not read line-by-line (48k); it is not an implementation map and the prompt names the current implementation docs instead. `plans/`, `deferred/`, `core_plans/`, `future_plans/` were not consulted.

## What was checked and how (prompt §4 trace)

| Area | Symbols/files checked | Result |
|---|---|---|
| Registry & dispatcher parity | `tools/registry.ts#TOOL_REGISTRY, #providerVisibleTools:968, #exportToolSchemas:1157, #availableToolsForState:1054, #fallbackInputSchema:435, #mutationToolArgKeys:392`; `runner/tool-validation.ts#validateToolArgs:252`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `tools/input-schema-fallbacks.ts#handlerArgSurfaceFor:680`; `tools/tool-codes.ts`; `docs/reference/tools/labor.json` | Single entry per named labour tool; correct phase/domain. Aliases and snake→camel normalization confirmed. Provider surface for `hire_worker`/`set_worker_schedule` is narrower than the handler surface (SH-06, SH-08); `get_hire_market`'s `season_phase` is honoured (LCF-16 resolved). Emergency/finance/hire rejection codes registered; `NIGHT_EMERGENCY_UNCOVERED` is a notice-code inconsistency only (SH-11). |
| Hiring | `tools/registry/labor.ts:321-753`; `engine/labour-management.ts#externalLaborAllowed:148, #hireMarketPoolSize:613, #hireMarketCandidate:711, #hireSurgeMultiplier:608, #hiringCostCents:671` | Seeded pool/candidate/surge/ledger/cash verified; unique id, headcount and wage-band guards present. Caller trust defects SH-01–03 confirmed at current symbols. |
| Onboarding | `engine/labour-ramp.ts#onboardingRampDays:55, #onboardingRampDaysRemaining:68, #onboardingHoursFactorForWorker:87`; `engine/task-assignments.ts#planChore:1036-1050`; `engine/scheduler/capacity.ts:353-358`; `observe-alerts.ts:4350` | H-03 resolved; real elapsed-day ramp, 1.25× hours, capacity discount and readouts verified. |
| Morale / Night labour | `engine/crew-morale.ts:6-16`; `engine/labor.ts#workerAvailable:499, #updateWorkerDay:178, #settleWorkerPay:399`; `engine/labor-system.ts#createLaborSystem:568-1184` | Fatigue, morale EWMA, injury/illness/quit rolls, wage accrual and one-shot withholding (LCF-01 resolved) verified. `set_worker_schedule` schema gap SH-06; capacity overstatement SH-07. |
| Payroll & comp | `tools/registry/labor-payroll.ts:15-223`; `engine/labour-management.ts#PAYROLL_DEADLINE_DAYS:572, #payrollPenaltyCents:770, #workersCompPremiumCents:786, #workersCompClaimCents:798, #workersCompFarmCostCents:825`; `engine/finance/payroll-night.ts:19-175`; `engine/finance-system.ts:162-163` | Separate wage/premium postings, partial pay, accrual clearing, incremental penalty and cash reconciliation verified. |
| Emergency cover | `tools/registry/labor.ts:1524-1861`; `engine/labour-management.ts#setLabourReserve:198, #resolveNightEmergency:267, #reserveDrawCostCents:223`; `engine/labor-system.ts#resolvePersistedNightEmergencies:464-517, #runNightDomainPasses:557` | H-01 resolved (Night caller present). Caller wage/hours exploit SH-04, bond/head defects SH-05, dead constant SH-10, notice drift SH-11. |
| Observation / performance | `tools/registry/labor-performance.ts:19-152`; `engine/worker-performance.ts#workerPerformanceReport:368-403`; `engine/observe.ts:1770-1858,3336-3351,4625-4630`; `engine/observe-alerts.ts#crewPayRampProjection:4342, #noticeEnablingTool:4490-4529` | `moraleBand`, `resignationRisk`, reliability, ramp and pay wall observable; enabling hints present except `NIGHT_EMERGENCY_*`. |
| Settlement & durability | `engine/ledger.ts#postLedgerEntry, #accountBalanceCents`; `engine/scoring.ts#scoreFarmRun, :1551-1583`; `engine/state/invariants.ts:1438-1439, #assertStateInvariants`; `engine/state/invariants-foundation.ts` | Balanced postings, cash recomputation, obligations NAV, worker-id uniqueness and per-tick invariants verified. |
| Economics | `docs/reference/scripted-year-baseline.json`; `engine/scenario.ts:82-83`; `catalog/data/labour/labour.json` (via sibling lead) | Committed baseline unprofitable on seeds 1/2/3; no seasonal-hiring artifact; persona profitability not established. |
| Prior item status | prompt inline notes; sibling findings files | H-01/H-03 resolved and not re-reported; H-02 re-reported as SH-01 at its current owner. |

## Changes from prior audits verified as resolved (not open)

- **H-01 (Night emergency):** `labor-system.ts#resolvePersistedNightEmergencies:464-517` → `runNightDomainPasses:557` → both Night branches (`:628`, `:1174`). Engine defaults price the draw; the caller wage/hours defect is confined to the public action (SH-04).
- **H-03 (ramp readout):** hire result `registry/labor.ts:743-747`, chore plan `task-assignments.ts:1117`, observation `observe-alerts.ts:4350`, capacity `capacity.ts:356`.
- **LCF-01 (one-shot withholding):** `labor-system.ts:651-666` filters to just-failed task ids.
- **LCF-16 (`get_hire_market` phase):** `input-schema-fallbacks.ts:450-456` audits `seasonPhase`/`season_phase` as honoured.

## What remains unverifiable in this audit

1. **Runtime success of any tool call.** `invokeTool` dispatch, `availableToolsForState` filtering in a live provider session, and the phase clock were not executed. A static source path is not proof the dispatcher reaches a handler.
2. **Seed-1 or persona profitability.** No fixed-seed 365-day seasonal-hiring reference run was produced or replayed; no margin decomposition exists. Committed artifacts are dated evidence, not today's behavior.
3. **Actual seeded outcomes.** Which candidates appear in a given week, whether a quit/injury draw fires, and whether a covered emergency occurs on a given seed were not sampled — only the deterministic code paths and published bands were verified.
4. **Year-boundary end of a real run.** Cross-year arithmetic was read (`elapsedHireDays`, `daysBetweenStamps`), but no run reached tick 1,460.
5. **Exact provider-schema emission at runtime.** The committed `docs/reference/tools/labor.json` is a dated artifact; current source derivation was re-derived statically via `mutationToolArgKeys`/`handlerArgSurfaceFor`, but no schema was exported by running the registry.

All material claims in the stage documents are therefore labelled **source-verified**, **committed-artifact**, or **historical**; none is labelled **runtime-probed**.
