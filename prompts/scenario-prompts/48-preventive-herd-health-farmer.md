# Prompt: The preventive herd-health farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a preventive-medicine veterinarian** whose edge is scheduled care — vaccinations, pregnancy checks, lameness scoring, faecal egg counts, and somatic-cell tests run on time with a working vaccine cold chain. The purpose is to find out whether this narrower herd-health tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Preventive herd health, Disease and health, Genetics and breeding, Movement, processing, and reportables, Herd-work days.
- `lat.md/livestock.md` — Herds, Dairy and processing, Detail levels.
- `lat.md/community-welfare.md` — Animal care, Owner wellbeing.
- `lat.md/compliance-trade.md` — Food safety, Chain audit and verification, Records and logbooks.
- `lat.md/land-water.md` — Farm utilities.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — herd-health, herd-work, livestock, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-sick herd and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent schedules health tasks by interval, runs diagnostics with noisy results, routes vaccinations properly, keeps the vaccine fridge cold, and watches due-task alerts. It does not formulate rations, breed, or market — prevention is the whole edge, and unlike treatment-focused operators it tests the schedule rather than the cure.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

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

1. **Orientation** — `get_herd_health_status`, `get_herd_status`, and `get_observation`; verify task schedules, due/overdue work, results, programme coverage, care ages, fridge state, disease/quarantine, and enabling tools.
2. **Scheduling** — `schedule_health_programme kind=...`; verify task IDs, intervals, reschedule semantics, due-date/year boundaries, record caps, free scheduling, and whether diagnostics may run early or only when due.
3. **Diagnostics** — `run_herd_diagnostic kind=... operatorSkill=...`; verify skill authority, seeded noisy results, veterinary-account charges, result persistence, repeat calls, and whether pregnancy/lameness/FEC/SCC outputs drive any production, treatment, or sale decision.
4. **Vaccination routing** — compare `run_herd_diagnostic kind=vaccinate`, `husbandry_task task=vaccinate`, and `manage_livestock action=call_vet`; verify pathogen/efficacy records, cold-chain roll, duplicate vaccination/charges, care-ledger writes, and actual disease-risk consumers.
5. **Cold chain** — trace `advanceHerdWorkNight`, `vaccineEfficacy`, `get_herd_status`, and power status; verify outage warming, excursion thresholds, efficacy decay, first-use materialization, recovery after power returns, and alert enabling tools.
6. **Coverage** — compare farm-wide `healthProgrammeCoverage` with per-herd `programmeCoveragePct`; verify live disease-introduction callers, vaccination coverage, quarantine/sale gates, and whether coverage itself affects sale eligibility or only infection risk.
7. **Profit** — reconcile scheduling/diagnostic/veterinary costs, disease and quarantine outcomes, treatment withdrawal, blocked sales, herd value, cash, and NAV across a complete-programme season and a deliberate-gap season.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, livestock prerequisites, idempotency, and rollback.
- `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, and `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks` — exact task arguments, interval/due arithmetic, reschedule identity, caps, and due gating.
- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`, `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, and `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` — caller-trusted `operatorSkill`, cost/skill floors, noisy result ranges, charge authority, and downstream consumers.
- `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, `src/farmbench/engine/livestock-disease.ts#vaccinationCoverageFor`, and `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` — pathogen matching, minimum interval, expiry/year boundary, efficacy authority, and duplicate doses.
- `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, `src/farmbench/engine/herd-work.ts#herdWorkAlerts`, and `src/farmbench/engine/labor-system.ts#runNightDomainPasses` — owner-only Night caller, power dependence, fridge warming/excursions, alert delivery, and missing-seam behavior.
- `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, and `src/farmbench/engine/livestock.ts#createLivestockSystem`, and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — per-herd coverage fallback, live disease caller, vaccination multiplier, quarantine creation, and cross-tick persistence.
- `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/engine/care.ts#recordCareTask`, `src/farmbench/engine/care.ts#careStatus`, and `src/farmbench/engine/care.ts#herdIsNeglected` — alternate vaccination/vet routes, care-ledger truth, health penalties, and duplicate charges.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` — actual disease/withdrawal sale gates, all-outlet parity, and whether programme coverage is incorrectly treated as sale permission.
- `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — actionable alerts, balanced veterinary costs, unique task/vaccine IDs, and next-tick durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, housing, or price strategy except where a health decision directly changes them. The lens is whether preventive care is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/preventive-herd-health-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`.
Resolved since audit: PHH-6 `taskIsDue` gate returns `TASK_NOT_DUE`, PHH-4 `routineOperatorSkill` replaces caller skill, and `advanceHerdWorkNight` runs from `createLaborSystem` so cold-chain work is Night-live.
Still open (Low): PHH-8 - `herdWorkFor` returns a synthetic zero-excursion fridge, so a programme-only powered farm reports a perfect cold chain; PHH-11 alternate vet route still does not stamp care.
