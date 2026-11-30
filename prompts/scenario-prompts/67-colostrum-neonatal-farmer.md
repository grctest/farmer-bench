# Prompt: The colostrum-and-neonatal farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a newborn specialist** whose edge is the first hours — administering colostrum inside the window, balancing minerals, and keeping copper safe so calves and lambs survive to weaning. The purpose is to find out whether this narrower neonatal tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth; Welfare and husbandry; Genetics and breeding.
- `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/compliance-trade.md` — Food safety.
- `lat.md/finance.md` — Ledger.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current livestock, foundation, and follow-up owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a high-survival calving season is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-survival herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hits every colostrum window, corrects deficiencies with balanced minerals, respects copper-toxicity withdrawal, and watches dystocia risk into calving. It does not select matings, formulate grower rations, or market — neonatal survival is the whole edge, and unlike the breeding geneticist it tests the birth window rather than the mating decision.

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

1. **Orientation** — trace `get_herd_status` and `get_observation`: are due births, calving dates, dystocia risk, newborns, colostrum reserve/window, and mineral deficiencies visible before the window closes?
2. **Colostrum** — trace `give_colostrum` and `manage_livestock action=colostrum` aliases: herd selection, litres/calves arguments, two-day window, reserve consumption, fed/missed counts, and survival effect.
3. **Minerals** — trace `manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units, Night balancing, and real correction of flags.
4. **Copper safety** — trace sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes, vet cost, deaths, disease introduction, and withdrawal gates.
5. **Dystocia** — trace `manage_livestock action=assist_birth`, calving/parturition aliases, method costs, operator skill, seeded losses, and dam/calf outcomes.
6. **Survival accounting** — trace births, colostrum coverage, neonatal mortality, head/value changes, movement records, and sale eligibility through weaning.
7. **Profit** — compare timely, missed, poisoned, and unassisted births through surviving productive head, treatment cost, withdrawals, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, and `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify the standalone `give_colostrum` registration, its `colostrum` action metadata, the `manage_livestock` aliases, and mutation phase locks despite `*` registry phases.
- `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS`, `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`, and `src/farmbench/engine/livestock-nutrition.ts#colostrumMortalityInputs`; verify window arithmetic, litres, calf counts, partial/missed feeding, and the actual mortality caller.
- Mineral and copper paths through `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose`, `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning`, `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`, and `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS`; verify species/product gates, dose units, inventory consumption, health/death effects, and withdrawal persistence.
- Dystocia and gestation through `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`, `src/farmbench/engine/livestock-ration.ts#dystociaRisk`, `src/farmbench/engine/livestock-breeding.ts#advanceGestation`, `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, and `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; verify assisted and automatic calving use consistent risk and record live births/deaths once.
- Live Night and sale gates through `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; verify treated newborns and copper outcomes block the appropriate products and outlets.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, and `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`; verify bounded colostrum/mineral records, unique treatment IDs, cash/ledger agreement, head/value accounting, and a second birth cycle.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mate selection, grower rations, health programmes, or price strategy except where a neonatal decision directly changes them. The lens is whether newborn care is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: CN-A (`COLOSTRUM_WINDOW_DAYS=2` and `resetColostrumForYear`), CN-B (`mineralStatus` state-derived and published by `herdStatus`), CN-C (`assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS=28` live), CN-E (dam-side dystocia risk published), CN-F (weaned-head accounting feeds sale/NAV).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) CN-D - colostrum feeding mutates reserve/fed counts but posts no ledger entry and consumes no replacer lot, so the survival intervention has no cash trace.