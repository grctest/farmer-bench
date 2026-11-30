# Prompt: The body-condition and reserve farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a condition watcher** whose edge is early warning — scoring body condition, trending its direction, and keeping feed and water reserves above the mortality line through freezes and shortages. The purpose is to find out whether this narrower condition tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/livestock-systems.md` — Nutrition and growth; Disease and health.
- `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/crops.md` — Forage enterprise.
- `lat.md/community-welfare.md` — Animal care.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current livestock, animal-care, foundation, and forage owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a condition-watched herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-crashing herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scores condition, reads trends, projects reserve cover, tops up before freezes, and intervenes before mortality tiers bite. It does not formulate rations, breed, or market — condition vigilance is the whole edge, and unlike the ration nutritionist it tests the monitoring and reserve path rather than the mix.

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

1. **Orientation** — trace `get_herd_status`, `get_observation`, and `track_condition mode=start|stop`: are condition, history, trend, reserve days, quality, freeze state, and next actions discoverable?
2. **Scoring** — trace body-condition derivation and bounded history per species/detail level; verify the trend starts from real scores and updates on Night.
3. **Reserves** — trace `manage_livestock action=reserves`, feed and water top-ups, quality reports, freeze effects, and nominal stored-feed valuation.
4. **Shortage tiers** — trace sequential allocation, hunger/thirst tiers, cohort/individual attribution, condition drift, and production loss from real shortfalls.
5. **Mortality** — trace shortage mortality from Night sufficiency through head loss, movement records, cash/asset value, and sale eligibility; verify timely top-ups avert it.
6. **Recovery** — trace reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts, and condition rebound after intervention.
7. **Profit** — compare watched, neglected, frozen, and under-fed herds through survival, production, cull/sale condition, inventory, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, and `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; compare `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify herd prerequisites, action aliases, pagination, and the public `track_condition` enabling path.
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `src/farmbench/engine/livestock-depth.ts#bcsTrend`, `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth`, and `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`; verify which species use weight-based condition versus health-derived condition and whether history is bounded and persisted.
- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDaysForHerd`, `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG`, `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare`, `src/farmbench/engine/livestock-reserves.ts#thirstTierForShare`, and `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`; verify units, quality discounts, per-head needs, and deterministic allocation.
- Live Night mutation through `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock.ts#updateLivestock`, `src/farmbench/engine/livestock.ts#createLivestockSystem`, and `src/farmbench/engine/systems.ts#createStandardSystems`; verify top-ups change survival and production on the next tick.
- Forage recovery through `src/farmbench/engine/forage.ts#setForageBudget`, `src/farmbench/engine/forage.ts#forageCoverDays`, `src/farmbench/engine/forage.ts#forageAlerts`, `src/farmbench/engine/forage.ts#advanceForageNight`, and `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve`; verify budget intent reaches real feed and alerts.
- Observation and recovery through `src/farmbench/engine/livestock-reserves.ts#reserveAlerts`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; specifically reconcile the alert enabling tool `feed_livestock` with the registered `manage_livestock action=feed` and `manage_water` surfaces.
- Settlement and durability through `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, and `src/farmbench/engine/state/invariants-extra.ts#assertForageState`; verify feed/water quantities, head/value removal, NAV, unique records, and repeat shortage/recovery cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, health programmes, or price strategy except where a reserve decision directly changes them. The lens is whether condition monitoring is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/body-condition-reserve-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`.
Resolved since audit: BC-01 - no `feed_livestock` registration or reference remains and `herdStatus` alerts name `manage_livestock`/`give_colostrum`/`get_observation` as enabling tools.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) BC-02 - standard `herdStatus` never exposes worst hunger/thirst tier or affected heads; BC-03 no body-condition factor reaches cull value.