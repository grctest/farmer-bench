# Prompt: The forage-and-hay enterprise farmer

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a hay/forage farmer** whose product is standing hay and baled lots — sold for feed or consumed by a small home herd — with weather-driven curing, storage spoilage, lab results, and a head-day feed budget. The purpose is to find out whether this narrower enterprise works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Forage enterprise; Crop development; Yield and harvest; Crop quality and rotation memory.
- `lat.md/crop-operations.md` — Quality grading; Hauling and storage; Operation handlers.
- `lat.md/livestock-systems.md` and `lat.md/livestock.md` — ration consumption, reserves, and the optional small home herd.
- `lat.md/information-programs.md` — Physical letters and light triage as the shared latency model to compare against; current forage tests resolve their own delayed result, so verify rather than assume letter routing.
- `lat.md/weather.md` and `lat.md/environmental-systems.md` — rain, drying, work windows, and storage exposure.
- `lat.md/scheduler.md` and `lat.md/simulation.md` — forage work orders, completion, and Night progression.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, and `lat.md/scoring.md` — `sell_forage`, product pricing, storage costs, and inventory NAV.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, and `lat.md/code-quality-improvements.md` — forage seam validation and current tool ownership.

Understand the actual `manage_forage` action surface, the difference between windrows and inventory lots, and which Night helper has a live caller before tracing hay production.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hay farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants an eligible forage crop, schedules mow/rake/bale work from seeded weather, cures windrows over Night, bales into a provenance lot plus an ordinary `hay` inventory lot, sets a head-day forage budget, handles delayed lab results, and sells surplus hay or feeds it home. It does not run a dairy or beef enterprise for sale, nor grain marketing.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `manage_forage action=status`, `get_field_status`, `get_weather_forecast`, and `get_profit_levers`; verify eligible crop/storage bands, current windrows/lots, cure advice, alerts, and capacity prerequisites.
2. **Establishment** — `order_input` and `plant_field` for an eligible forage crop; verify catalog access, seed units, field work activation, stand establishment, and the actual `FORAGE_CROPS` set rather than assuming every forage id is supported.
3. **Cutting and curing** — `manage_forage action=schedule operation=mow_forage`, then `rake_forage`; verify work-order effects, seeded weather, `advanceForageNight`, rain/moisture/quality changes, and actionable blocked/recovery notices.
4. **Baling and storage** — `manage_forage action=schedule operation=bale_forage`; verify maturity/salvage gates, storage cost, quantity/value, provenance lot plus ordinary `hay` lot, unique IDs, and Night spoilage synchronization.
5. **Budget, labs, and use** — `manage_forage action=budget`, `manage_forage action=test`, `forageCoverDays`, and optional `mix_tmr`/`manage_livestock action=feed`; verify delayed RFV result, inventory revaluation, feed consumption, and budget effects without inventing a second feed ledger.
6. **Sale** — `sell_forage` for `hay` or `silage`; verify lot selection, quantity units, catalog price, tested RFV adjustment, caller-price rejection, lien gate, inventory consumption, and cash posting. Do not assume `sell_spot` handles hay.
7. **Profit and repeatability** — reconcile seed, mow/rake/bale, storage, tests, spoilage, feed use, and sale proceeds; repeat a cutting cycle and test rain damage, blocked baling, depleted lots, and year-boundary storage. Separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — verify the single `manage_forage` registration and exact `schedule|test|budget|status` actions, operation names, arguments, phases, and aliases.
- `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `src/farmbench/engine/forage.ts#FORAGE_STORAGE`, `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, and `src/farmbench/engine/scheduler/index.ts#runScheduler` — trace mow/rake/bale completion into real windrow/lot state and identify failed-bale recovery.
- `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, and `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS` — prove the live Night caller, cure/spoilage streams, delayed tests, and no double advancement.
- `src/farmbench/engine/forage.ts#setForageBudget`, `src/farmbench/engine/forage.ts#forageCoverDays`, `src/farmbench/engine/forage.ts#testForageLot`, and `src/farmbench/engine/livestock-nutrition.ts#dailyForageAllowanceKgPerHead` — verify budget readouts, RFV propagation, and actual home-grown feed consumption.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, and `src/farmbench/engine/lender.ts#lienSaleGuard` — check exact lot/quantity/value settlement and safe rejection paths.
- `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/types.ts#ExtendedSystemsState`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — verify bounded fields/lots/tests, unique IDs, inventory linkage, and tick/year persistence.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/nav.ts#detailedNavSync` — determine whether forage status and alerts are directly observable and whether stored hay value enters NAV once.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cow/dairy depth or grain marketing except where hay feeds a herd or competes for a field.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/forage-hay-enterprise-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`.
Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: none - every prior forage finding still reproduces in current source.
Still open (High): F23-01 - `sell_forage` takes `cropId` from caller input and ignores the lot's persisted `storageQuality.cropId` when checking certification coverage.
