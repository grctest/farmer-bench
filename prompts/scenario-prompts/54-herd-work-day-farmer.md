# Prompt: The herd-work-day farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a muster-day manager** whose edge is handled herds — booking mustered hoof-trim, weigh, and FEC-directed drench sessions, reading real weights without inventing performance, and keeping the vaccine fridge cold so treatments work. The purpose is to find out whether this narrower herd-work tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Herd-work days; Preventive herd health; Routine procedures; Nutrition and growth.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/livestock.md` — Herds; Detail levels.
- `lat.md/machinery-labor.md` — Labor.
- `lat.md/land-water.md` — Farm utilities.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd and labour passes, and the public tool surface are supposed to work, and what a well-mustered herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hands-on herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent books muster days, weighs to learn true condition, drenches only on FEC direction with resistance awareness, and protects vaccine efficacy with power. It does not formulate rations, breed, or market — handling is the whole edge, and unlike routine-procedure or health-programme farmers it tests the mustered session (yard, weigh, drench, fridge) rather than individual treatments.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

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

1. **Orientation** — use `manage_herd_work action=status` (`M/A/E`), `get_herd_status` (`*`), `get_welfare_report` (`*`), and `track_condition` (`M/A/E`) to read sessions, resistance, fridge temperature/excursions, vaccine efficacy, weights, condition, and drench history. Verify that status names the next session or enabling tool.
2. **Booking** — use `manage_herd_work action=schedule` (`M/A/E`) with `herdId`/`herd_id`, `kind`, and optional `day`; `trim` aliases to `hoof_trim`, and the closed kinds are `hoof_trim`, `weigh`, and `drench`. Verify price, due-day validation, session identity, and whether booking creates a scheduler order or only a muster record.
3. **Weigh sessions** — use `manage_herd_work action=weigh` (`M/A/E`) with `sessionId`/`session_id`. Verify the seeded reading, `DEFAULT_CULL_WEIGHT_KG` fallback for an unweighed herd, average-weight update, one-time completion, and downstream cull/processor valuation; no caller weight may invent performance.
4. **Drench decisions** — use `manage_herd_work action=drench` (`M/A/E`) with `sessionId`, `product`/`product_id`, and optional `fecEpg`/`daysSinceFec`. Trace derived FEC fallback, caller overrides, `drenchEfficacy`, compounding resistance, `recordTreatment`, withdrawal ticks, product gates, and session completion; verify that fabricated FEC cannot bypass the intended decision without being exposed.
5. **Cold chain** — trace `advanceHerdWorkNight` warming the fridge without power into `vaccineEfficacy`, then compare `husbandry_task task=vaccinate`, `run_herd_diagnostic kind=vaccinate`, and `manage_herd_work action=status`. There is no public `manage_fridge` action in the current registry; prove how grid/generator state reaches efficacy and how the agent recovers power.
6. **Condition follow-through** — use `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`, and `get_herd_status` after a session. Verify `bodyConditionScore`, `bcsTrend`, `conditionDrift`, and `feedHazardTrigger` callers, bounded history, and whether real weight/condition changes reach welfare, growth, or sale value.
7. **Profit** — reconcile session, drench, treatment, power, and follow-up costs against weight, condition, mortality, withdrawal-blocked sales, and NAV. Repeat weigh/drench cycles and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` against `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`, `src/farmbench/engine/herd-work.ts#runWeighSession`, `src/farmbench/engine/herd-work.ts#runHoofTrimSession`, `src/farmbench/engine/herd-work.ts#runDrenchDecision`, and `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`; check `action`/`verb`, `trim`/`hoof_trim`, id aliases, fallback schema keys, and the livestock-only availability gate.
- `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` and `src/farmbench/engine/herd-work.ts#runWeighSession`; verify the seeded baseline is species-specific and cannot inflate auction or processor book value.
- `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; the efficacy owner is `livestock-husbandry.ts`, not `application-constraints.ts`.
- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`, `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, and `src/farmbench/engine/labor-system.ts#createLaborSystem`; trace the re-export used by handlers, the owner-only Night path, and every vaccination consumer.
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `src/farmbench/engine/livestock-depth.ts#bcsTrend`, `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, and `src/farmbench/engine/livestock-reserves.ts#conditionDrift` through `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; identify helpers with no production caller.
- `src/farmbench/engine/herd-work.ts#herdWorkAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; reconcile `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check duplicate session/notice/treatment IDs, safe-integer head and dose quantities, caller-trusted FEC/weight/skill values, seeded repeatability, one-time completion and retry behavior, withdrawal propagation to every sale outlet, power-state provenance, and rollback after a rejected session.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit individual routine procedures, scheduled health programmes, ration formulation, or marketing except where a muster decision directly changes them. The lens is whether herd-work days are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/herd-work-day-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`.
Resolved since audit: HW-04 - `feedHazardLotNotice` calls `feedHazardTrigger` with `uniqueNoticeId` from `advanceHerdForTick`; HW-05 - species cull weights, `vaccineEfficacy` re-export and `advanceHerdWorkNight` from `createLaborSystem`.
Still open (Medium): HW-01 - `scheduleHerdWorkDay` posts cost without a queued work-order/activation path; HW-02 caller skill is ignored but not echoed on success.
