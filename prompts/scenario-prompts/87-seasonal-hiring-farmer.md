# Prompt: The seasonal-hiring farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a peak-season staff manager** whose edge is timing the labour market — hiring into depth, riding onboarding ramps, protecting morale, and settling payroll inside deadlines around planting and harvest peaks. The purpose is to find out whether this narrower hiring tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor, Hiring, morale, and comp, Worker skill, authority, and standing rosters.
- `lat.md/scheduler.md` — Capacity, Scheduling loop, Carry-over and resume, Crew capacity caveat.
- `lat.md/community-welfare.md` — Owner wellbeing, Owner work capacity.
- `lat.md/environmental-systems.md` — Worker safety.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Insurance and payroll, Obligations, tax, and bankruptcy.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Invariant hub, Foundation and extra.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Schema fallbacks, Argument normalization, Machinery and operations tools.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour passes, and the public tool surface are supposed to work, and what a well-staffed peak season is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-shorthanded farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hires ahead of peaks, respects onboarding ramps, watches morale and resignation risk, covers after-hours emergencies, and pays on time. It does not train skills, set specialties, or manage production — hiring timing is the whole edge, and unlike the crew-development farmer (who builds capability) it tests market timing: depth, ramps, and retention.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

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

1. **Orientation** — use `get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity`, and `get_upcoming_obligations` to discover pool depth, candidate skill/reliability/wage asks, crew slots, fatigue, morale, payroll due state, and enabling tools. Verify that all payroll and retention facts needed before hiring are observable without a hidden status tool.
2. **Market timing** — `hire_worker` (`action=hire`, phase M/A/E) must expose role, candidate `index`, `seasonPhase`/`season_phase`, skill, wage, shift, reliability, certifications, and comp aliases. Trace seeded pool selection, surge pricing, hiring-cost ledger posting, headcount/duplicate-ID guards, and whether omitting skill/reliability truly binds the selected candidate rather than caller defaults.
3. **Onboarding** — trace `onboardingRampDays` into task planning and observable crew state. Verify elapsed-day behaviour for low-skill hires, peak-phase extensions, recovery after the ramp, and repeated hires; a constant remaining-days read with no completion path is not a ramp.
4. **Morale and retention** — follow fatigue, hours, pay lateness, housing, injuries, `moraleBand`, `resignationRisk`, and Night quit rolls through `get_worker_performance`, `set_worker_schedule`, and observation alerts. Prove that timely hiring and payroll change retention and capacity, and that resignation leaves accrued wages payable.
5. **Payroll** — `pay_payroll` must settle integer wage amounts before the seven-day deadline, post wages and covered-hand comp premiums separately, preserve partial-payment state, and avoid duplicate charges. Trace Night ageing, `payrollPenaltyNight`, workers-comp claims, withheld pay, upcoming obligations, cash/ledger reconciliation, and retry after insufficient funds.
6. **Emergencies** — `set_labour_reserve` and `resolve_night_emergency` must expose `onCallHead`/`bondCents` and the published emergency kinds, hours, wage, and loss outcomes. Verify the current M/A/E phase contract, whether any Night system calls the resolver, bond accounting, caller-trusted wage/hours, and worker-reassignment alternatives (`assign_task`, `delegate_work_order`) with urgency premiums.
7. **Profit** — compare thin versus timely crews under the same fixed seed through schedulable capacity, task quality, overtime, hiring surge, payroll fines, comp claims, and emergency losses into cash and dual-basis NAV. Verify a second peak/hire cycle, year-boundary payroll state, invariants, and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and duplicate/shadow entries for every named labour tool.
- Hiring through `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#externalLaborAllowed`, `src/farmbench/engine/labour-management.ts#hireMarketPoolSize`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier`, and `src/farmbench/engine/labour-management.ts#hiringCostCents`. Verify candidate-index bounds, seeded week/phase selection, caller-controlled skill/reliability/no-show economics, wage bands, certifications, unique worker IDs, headcount caps, and cash rollback.
- Onboarding and task capacity through `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, `src/farmbench/engine/task-assignments.ts#planChore`, `src/farmbench/engine/task-assignments.ts#rollTaskAttendance`, `src/farmbench/engine/labor.ts#workerAvailable`, and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Verify ramp completion, attendance, fatigue, hours, pay units, and that hired hands create real scheduler slots.
- Morale and Night labour through `src/farmbench/engine/crew-morale.ts#moraleBand`, `src/farmbench/engine/crew-morale.ts#resignationRisk`, `src/farmbench/engine/labor.ts#updateWorkerDay`, `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, and `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. Verify owner-only versus hired-crew paths, injury/quit timing, wage accrual, notice uniqueness, and that no Night domain is skipped when `state.labour` is absent.
- Payroll and comp through `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/engine/labour-management.ts#PAYROLL_DEADLINE_DAYS`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, `src/farmbench/engine/labour-management.ts#workersCompClaimCents`, and `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`. Verify one posting per obligation, incremental penalties, covered-share math, partial payments, and reserve-bond isolation.
- Emergency cover through `src/farmbench/engine/labour-management.ts#setLabourReserve`, `src/farmbench/engine/labour-management.ts#resolveNightEmergency`, `src/farmbench/engine/labour-management.ts#reserveDrawCostCents`, `src/farmbench/engine/labor-system.ts#rollWorkerIllness`, and `src/farmbench/engine/labor.ts#workerAvailable`. Search every resolver caller; verify whether the public M/A/E action has a live Night trigger or is only caller-invoked, and test covered/uncovered loss and bond durability.
- Observation and performance through `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/engine/worker-performance.ts#workerPerformanceReport`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Verify crew/pay/morale readouts, actionable rejection hints, and consistency between observation and status tools.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-foundation.ts#assertFoundationSeams`. Verify wages, premiums, claims, and penalties reach cash/NAV once and survive retries, phase changes, and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill training, specialty assignment, safety exposure management, or production planning except where a hiring decision directly changes them. The lens is whether hiring timing is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/seasonal-hiring-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`.
Resolved since audit: H-01 (Night emergency) is RESOLVED - `resolvePersistedNightEmergencies` in `labor-system.ts` now calls `resolveNightEmergency` at Night for burst pipes and cooler failures; H-03 (ramp readout) is RESOLVED - `onboardingRampDaysRemaining` is published as `rampDaysRemaining` by the hire tool and consumed by observation and task planning.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) H-02 - a hire with no market candidate index still accepts caller-authored reliability/no-show values inside the published bands (a named candidate now caps reliability and floors no-show odds).