# Prompt: The paid-information-portfolio farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent buys sensors and subscriptions, submits forecasts and runs strip trials to turn information into better marketing and agronomy decisions**. Precision (08) and forecast marketing (44) cover single tools, not the purchased information portfolio as an economic loop.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Sensors and subscriptions` — purchase, fidelity and lag.
- `lat.md/information-programs.md#Information dating` — freshness and staleness.
- `lat.md/precision-agronomy.md#Strip trials` — on-farm inference.
- `lat.md/events-markets.md#Markets and prices` — advice into sale timing.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — sensor, subscription, forecast and trial tools are provider-visible with complete schemas.
- **Reachable** — cash and covered sources let the agent buy and bind information assets.
- **Executed** — each purchase posts one expense and creates a state-bound asset with a unique id.
- **Effective** — `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier` and `adviceQualityMultiplier` change the agent's view, not the hidden truth.
- **Observable and recoverable** — coverage, lag and freshness are disclosed; an expired feed or stale advice shows its enabling tool.
- **Settled and durable** — information costs survive the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — a second season must re-purchase, and a strip trial cannot be replayed for a second conclusion.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Portfolio purchase** — sensors and feeds cost real cash, bind to fields or sources, and cannot be bought with caller prices.
2. **Fidelity** — each asset tightens only the band it covers and never discloses hidden truth.
3. **Forecast skill** — a submitted forecast is scored against realised weather or price with a published horizon.
4. **Trial inference** — a strip trial produces a state-bound confidence interval the agent can use in a real input decision.
5. **Settlement** — information costs and any resulting marketing decision post once and reconcile with NAV; a read-only value-of-information readout is a finding if it never changes a decision.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` — that purchases change fidelity.
- `src/farmbench/engine/strip-trials.ts`, `src/farmbench/providers/prompt.ts#buildDayPrompt`, `src/farmbench/engine/scoring.ts#computeNav` — that the improved view reaches a priced decision.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/paid-information-portfolio-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`.
Changed files: `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/tools/registry/info-economy.ts`.
Resolved since audit: one `infoEconomyToolEntries` registry view with state-bound, catalog-priced `buy_sensor`/`subscribe`; fidelity centralized; strip-trial CI and state-bound variety decision wired into Night settlement (`settleStripTrialsNight`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) F110-01/INF-01 - purchased fidelity tightens observations only; no handler turns it into a state-priced sale-timing or input decision; (Low) INF-02 - identical strip trials can be started repeatedly.