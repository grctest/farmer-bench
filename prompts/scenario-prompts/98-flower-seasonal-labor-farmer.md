# Prompt: The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a seasonal-labor-dependent flower farmer** whose edge is hiring, ramping, and developing a peak cutting crew, managing fatigue and PPE, charging each cut to labor, and meeting florist delivery commitments while staying profitable. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor, hiring/ramp, fatigue, payroll, certifications, and owner capacity.
- `lat.md/scheduler.md` — Work orders, capacity, and carry-over for hand cutting.
- `lat.md/crop-operations.md` and `lat.md/crops.md` — Harvest work and the `flowering` stage that sets the cutting peak.
- `lat.md/marketing-channels.md` — Direct channels, standing, and delivery windows.
- `lat.md/compliance-trade.md` — Labor filings, PPE, and safety evidence; `lat.md/finance.md` — Payroll and ledger.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/scoring.md` — current ownership and NAV.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, crew capacity, and the public tool surface are supposed to work, and what a seasonal-crew flower enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this crew-dependent flower farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the hire market, hires seasonal cutters at peak, ramps and trains them, schedules standing cutting duties, enforces PPE and rest, charges payroll and workers' comp, tracks each cutter's cost per cut, and commits to florist delivery windows. It does not run livestock, grain marketing, or protected-structure construction except where those affect the cutting calendar. Its whole edge is people: the audit must show that a hired, ramped, fatigued, and certified cutter actually changes cutting capacity, per-cut cost, quality, and delivery outcomes, not merely a roster.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset id, opening scenario/state and active domains, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Report technical support and economic viability separately.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, and `get_observation`; can the agent see candidate depth, wage asks, current crew, skill, exposure, and the next enabling tool before the bloom peak?
2. **Peak hiring** — `hire_worker` with `get_hire_market`; trace `seasonalCrewDemand`, `isPeakHirePhase`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `hiringCostCents`, and `onboardingHoursFactorForWorker`; verify candidate identity, peak premiums, skill bands, and rejection rollback.
3. **Scheduling cuts** — `set_worker_schedule`, `setStandingDuty`, `delegate_work_order`, and `bindRunnableCropWorkOrder`; verify `workerSkillFactor`, `reserveHoursForState`, queueing, and that a qualified cutter is bound to the cut rather than a caller label.
4. **Crew development** — `train_worker`, `coach_worker`, `promote_worker`, and `get_worker_performance`; trace `performanceScore`, `advanceWorkerPerformanceNight`, `moraleBand`, and `resignationRisk`; verify skill gains change cutting quality or speed and that morale has a live effect.
5. **Fatigue, PPE, and safety** — `rest_worker`, `buy_ppe`, `complete_safety_inspection`, and `evaluateWorkSafety`; trace `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor`, and `ownerExposureHazard`; verify fatigue/rest, PPE stock, and safety incidents actually change capacity or cost during repeat cutting.
6. **Payroll and compliance** — `pay_payroll`, `file_labour_compliance`, and `set_workers_comp`; verify `payrollDepositCents`, `payrollPenaltyCents`, `workersCompFarmCostCents`, `advanceLabourComplianceNight`, and deadline alerts for filings and PPE.
7. **Per-cut cost and delivery commitments** — combine cut counts with `hiringCostCents`, wage bands, onboarding hours, and `directCapacityRemaining`/`get_market_standing`; verify each cut carries a real labor charge, florist delivery windows bind standing, and a short crew produces an actionable alert rather than a silent miss.
8. **Profit and repeatability** — reconcile labor, training, payroll, workers' comp, PPE, fatigue losses, and bunch revenue into cash and NAV; repeat a second seasonal hiring/cutting cycle and cross a year boundary, keeping technical support separate from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Labor systems are implemented generally, but there is no flower-specific cutting task, no per-stem or per-bunch labor rate, and no florist delivery commitment tied to a cutting crew. **Do not cite invented symbols** such as `flowerCuttingCrew`, `stemCutLaborRate`, `floristDeliveryCommitment`, or `fatiguedFlowerCutter`. Cite only the nearest-owner symbols below, and record every missing flower-labor capability — cutting task, per-cut cost basis, fatigue effect, delivery gate, and NAV line — as a **finding** with the exact file/symbol where it belongs. A generic labor path that has never been bound to a cut is evidence of absence, not proof of a flower labor loop.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Hiring and ramp through `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#hireWorker`, `src/farmbench/engine/labour-management.ts#seasonalCrewDemand`, `src/farmbench/engine/labour-management.ts#isPeakHirePhase`, `src/farmbench/engine/labour-management.ts#hireMarketPoolSize`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier`, `src/farmbench/engine/labour-management.ts#hiringCostCents`, `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker`, and `src/farmbench/engine/labour-ramp.ts#ONBOARDING_PEAK_PHASES`.
- Scheduling and qualification through `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/workforce.ts#reserveHoursForState`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`.
- Development and morale through `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/worker-performance.ts#performanceScore`, `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `src/farmbench/engine/crew-morale.ts#moraleBand`, and `src/farmbench/engine/crew-morale.ts#resignationRisk`.
- Fatigue, PPE, and safety through `src/farmbench/engine/safety.ts#evaluateWorkSafety`, `src/farmbench/engine/safety.ts#safetyHazardRate`, `src/farmbench/engine/labour-compliance.ts#ppeStatus`, `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`, and `src/farmbench/engine/owner-exposure.ts#requiredOwnerCapability`.
- Payroll and commitments through `src/farmbench/engine/labour-management.ts#payrollDepositCents`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompFarmCostCents`, `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy herd-work, crop-share negotiations, or land expansion except where they compete for the same peak labor pool. The lens is whether seasonal hiring and crew development are live and profitable for a flower cutting operation.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/flower-seasonal-labor-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`.
Changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: SL-04 resolved - `applyFlowerHarvestCompletion` posts a `Flower cut labour` `labor`/`cash` line sized by `handHarvestLabourRequirementForCrop` and divided by `workerSkillFactor`; also SL-06 (`flower_cull`) and AUD-03.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) SL-05 half-resolved - florist delivery slots and priced shortfall exist, but `setStandingDuty` accepts only generic care/spray duties, so no crew-linked delivery miss; AUD-02 no flower heat branch.