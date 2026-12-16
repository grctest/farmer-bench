# Prompt: The mineral-and-copper-safety farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a trace-mineral balancer** whose edge is precision dosing — correcting deficiencies with balanced minerals while respecting copper-toxicity limits and withdrawal days. The purpose is to find out whether this narrower mineral tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — **Nutrition and growth**, **Disease and health**, and **Movement, processing, and reportables**.
- `lat.md/nutrient-herd-detail.md` — **Body condition and hazards** and **Reserves and mortality**.
- `lat.md/livestock.md` — **Herds** and **Detail levels**.
- `lat.md/compliance-trade.md` — **Food safety** and **Chain audit and verification**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Lifecycle and structure wear**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Observation and memory** and **Field and animals**; `lat.md/tool-plumbing.md` — **Livestock tools** and **Livestock action tables**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night mineral and herd passes, and the public tool surface are supposed to work, and what a mineral-balanced herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this deficiency-free herd and turning a profit. Use a documented fixed seed and the public tool surface. The agent identifies deficiencies, doses balanced minerals, assesses copper risk before supplementing, and honours withdrawal days after copper. It does not formulate energy rations, breed, or market — mineral balance is the whole edge, and unlike the ration nutritionist it tests the micro-nutrient path rather than the energy/protein mix.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `assess_mineral_status`, `get_herd_status`, `get_welfare_report`, and `track_condition`; verify inventory, daily need, cover, reported deficiency flags, BCS trend, and copper band are visible without implying a diagnosis the engine cannot make.
2. **Balancing** — trace `manage_livestock action=minerals` and its `mineral`/`mineral_supplement`/`supplement_minerals` aliases. Verify `inventoryLotId`, positive `quantityKg`, accepted `mineral-mix`/`sheep-mineral` products, inventory debit, `clearDeficiencies` behavior, health change, and Night reserve consumption.
3. **Deficiency evidence** — trace `manage_livestock action=set_mineral_deficiencies` and `set_deficiencies`/`record_deficiencies` aliases; verify `deficiencyFlags` validation and determine whether caller-reported flags can create or clear economic/health effects without state-backed diagnosis.
4. **Copper assessment and consequence** — use read-only `assess_copper_risk`, then commit through `manage_livestock action=minerals`; verify sheep × cattle-mineral dosing books toxicity, health/head loss, veterinary cost, individual stamps or group treatment, and the 100-head attribution cap rather than silently refusing.
5. **Withdrawal and sale gates** — verify copper withdrawal persists in ticks/days and blocks every live-animal and product outlet through the authoritative sale gate, with correct herd-level versus cohort/individual codes and an observable release path.
6. **Hazard and condition interplay** — trace `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path; verify mycotoxin, abrupt-switch, species-cross-use, and copper-mismatch hazards reach condition, mortality, and observations without bypassing mineral safeguards.
7. **Cost, profit, and repeatability** — follow mineral purchases, inventory consumption, veterinary bills, condition/survival changes, and terminal herd NAV through a second dosing cycle; distinguish technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on mineral balance and copper safety. Specifically verify:

- `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose`, `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`, `src/farmbench/engine/livestock-nutrition.ts#setMineralDeficiencies`, `src/farmbench/engine/livestock-nutrition.ts#mineralStatus`, and `src/farmbench/engine/livestock-nutrition.ts#mineralBalanceReport`.
- `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`, `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS`, and `src/farmbench/engine/livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP`.
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `src/farmbench/engine/livestock-depth.ts#bcsTrend`, `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, and `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`.
- `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`, and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; verify which hazard helpers have live tick callers.
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestockFollowups`, `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`, and `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`; verify action aliases, exact schemas, and handler argument reads.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and every sale outlet caller; verify withdrawal parity and non-destructive rejection.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify deficiency, copper, withdrawal, and enabling-tool readouts.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-forged deficiency/clearance labels, fractional mineral quantities, duplicate treatment/notice IDs, all-outlet withdrawal parity, rollback after invalid lots or quantities, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit energy rations, breeding, health programmes, or marketing except where a mineral decision directly changes them. The lens is whether mineral balancing is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/mineral-copper-safety-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: Prior 'caller-forged deficiency flags' is refuted (`setMineralDeficiencies` validates against a published set; `mineralStatus`/`mineralBalanceReport` derive from persisted flags); prior 'hazard helpers have no live tick caller' is refuted (`feedHazardTrigger`/`assessFeedHazard`/`feedHazardHealthFactor` are live).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) MN-01 is partially resolved - `livestockSaleGate` now publishes `attributionCapped`/`attributionCapHead`, but the 100-head attribution cap still yields different sale-gate outcomes by detail tier, and the documented group withdrawal is not backed by state (`applyCopperPoisoning` stamps only the capped animals and appends no group treatment).