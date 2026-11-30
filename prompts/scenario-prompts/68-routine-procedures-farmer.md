# Prompt: The routine-procedures farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a stockmanship technician** whose edge is done-right handling — dehorning, castration, tagging, hoof trimming, and dental checks performed by skilled-enough hands with paid, bounded, seeded outcomes. The purpose is to find out whether this narrower husbandry-procedure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Routine procedures; Welfare and husbandry.
- `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/community-welfare.md` — Animal care; Owner work capacity.
- `lat.md/machinery-labor.md` — Worker skill, authority, and standing rosters.
- `lat.md/compliance-trade.md` — Food safety.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current livestock action tables and workforce owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-handled herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this properly-handled herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent matches each procedure to a skilled operator, pays the fee, accepts seeded complication risk, and banks bounded records that downstream systems can read. It does not schedule health programmes, book muster days, or market — procedure discipline is the whole edge, and unlike the herd-work-day farmer it tests individual paid actions rather than mustered sessions.

Record the exact seed, ruleset, opening scenario, livestock-detail level, and 365-day horizon for every run or artifact; distinguish `standard` herd detail from `realism_v1` cohort/individual detail where relevant. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_herd_status`, `get_welfare_report`, and `get_observation`: are procedure history, species eligibility, due follow-ups, operator qualifications, and next actions discoverable?
2. **Skill gating** — trace state-derived operator skill, stockperson specialty, livestock-safety certification, owner capability, and under-skilled rejection recovery.
3. **Execution** — trace `manage_livestock` actions `dehorn`, `castrate`, `tag_id`, `hoof_trim`, and `dental`: exact action names, species gates, per-head cost, seeded complication, and bounded records.
4. **Downstream reads** — verify procedure records and scores actually feed welfare, health, sale gates, or observations; distinguish live consumers from published helpers.
5. **Vet interplay** — trace `call_vet`, `pregnancy_check`, `assist_birth`, and `treat` alongside routine work, including ledger-derived cash and shared withdrawal state.
6. **Complication costs** — trace treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings, and recovery paths.
7. **Profit** — compare skilled, under-skilled, repeated, skipped, and complicated procedures through welfare, production, sale access, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestockHusbandry`, and `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify `tag_id` rather than an invented `tag` action, all aliases, required herd/operator arguments, and phase locks.
- `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `src/farmbench/engine/routine-husbandry.ts#procedureAllowsSpecies`, `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`, `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, and `src/farmbench/engine/routine-husbandry.ts#MAX_PROCEDURES_PER_HERD`; verify state-derived skill, ignored caller `skill`, qualification gates, per-head integer cash, the `husbandry.routine` stream in `src/farmbench/core/rng.ts#RNG_STREAMS`, complications, and unique bounded records.
- Workforce enabling paths through `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `src/farmbench/engine/workforce.ts#setWorkerSpecialty`, `src/farmbench/engine/workforce.ts#attemptCertification`, and `src/farmbench/engine/routine-husbandry.ts#ROUTINE_SAFETY_CERTIFICATION`; verify hiring/training/certification can actually satisfy the procedure gate and that rejection names a real enabling tool.
- Health and vet interplay through `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, and `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestockHusbandry`; verify routine complications and vet/birth actions share withdrawal and ledger truth.
- Downstream consumption through `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore`, `src/farmbench/engine/livestock-welfare.ts#welfareIndex`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; search callers and verify records are not merely stored.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`; verify cash/ledger agreement, treatment and procedure caps, unique IDs, next-tick persistence, and a second procedure cycle.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit scheduled health programmes, mustered weigh/drench sessions, breeding, or marketing except where a procedure directly changes them. The lens is whether routine husbandry is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/routine-procedures-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
Resolved since audit: RP-01 is resolved post-audit: `procedureAdjustedSaleCents` is live in `registry-livestock.ts` sale pricing, so a clean procedure history changes realized price; also prior score-only-invariant, `SKILL_TOO_LOW` enabling tool and caller-`skill` filtering are fixed.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) RP-02 - `followUpDueDay` has no reader and no alert/enabling tool; RP-03 handler-vs-engine species codes and id collisions remain Low.