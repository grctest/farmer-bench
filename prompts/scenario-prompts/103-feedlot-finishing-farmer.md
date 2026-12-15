# Prompt: The feedlot finishing farmer (bought-in feeders only)

You are auditing FarmBench for agentic readiness under **one narrow production strategy: a finishing enterprise that buys feeder cattle, converts feed to gain and sells at weight with no breeding or calving branch**. No dedicated scenario among the existing production lenses covers bought-in finishing.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Animal entities` (absent from this checkout) — animal entity audit contract.
- `lat.md/livestock-systems.md#Nutrition and growth` — ration, FCR and switch penalties.
- `lat.md/livestock-systems.md#Genetics and breeding` — breeding authority that must not create a calving branch.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` — movement and sale gates.
- `lat.md/community-welfare.md#Animal care` — housing and welfare obligations.
- `lat.md/remediation-state.md#Agent-readiness v4 wave 1` (absent from this checkout) — livestock fix wave to re-verify.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow enterprise profitably. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Feeder identity** — `buyLivestock` stamps a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG` sets opening weight; no invalid birth year or invented heavy animal.
2. **Gain math** — `feedConversionAtWeight` and `dailyGainCeilingKg` drive real liveweight so a poor ration lowers sale weight, not just a notice.
3. **Ration discipline** — `evaluateRation` and `rationSwitchPenalty` enforce component completeness and switch loss across the documented transition days.
4. **Sale gates** — `livestockSaleGate` enforces withdrawal, movement certificate and standstill at the finishing outlet, and `sellLivestockProduct` posts one state-derived cash amount.
5. **No calving branch** — `breedable` must not create a calving path for feedlot stock; a second batch holds invariants and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`, `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` — that purchase weight and gain are live.
- `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — that ration and sale gates bite.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/feedlot-finishing-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: Wave-1 feeder defaults resolved (`buyLivestock` stamps a valid purchase age; `FEEDLOT_PURCHASE_WEIGHT_KG=380`); one authoritative `livestockSaleGate` and `removeHeadAndValue` cap write-downs at book value; F103-01 resolved (`breedable`/`breedingSpeciesForHerd` return null for `feedlot`, guarded by `FEEDLOT_NOT_BREEDABLE`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) FL-01 - finishing ration is phase-penalized on the shared cow-calf age curve (`cattlePhaseForAgeDays`) until day 365; FL-02 - caller `transitionDays` suppresses the ration-switch penalty; (Low) FL-03 - FCR readouts disagree with the Night tick; FL-04 - feedlot wean-age/premium entries remain latent.