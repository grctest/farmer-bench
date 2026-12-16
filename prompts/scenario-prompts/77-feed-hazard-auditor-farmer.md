# Prompt: The feed-hazard auditor farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a feed-safety screener** whose edge is refusal — flagging dangerous rations and contaminated feed before health cuts, condition drift, and mortality compound. The purpose is to find out whether this narrower feed-hazard tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/nutrient-herd-detail.md` — **Body condition and hazards** and **Reserves and mortality**.
- `lat.md/livestock-systems.md` — **Disease and health**, **Nutrition and growth**, and **Housing and grazing**.
- `lat.md/livestock.md` — **Herds** and **Detail levels**.
- `lat.md/crops.md` — **Forage enterprise**, **Crop quality and rotation memory**, and **Crop development**.
- `lat.md/compliance-trade.md` — **Food safety** and **Records and logbooks**.
- `lat.md/land-water.md` — **Farm utilities**; `lat.md/environmental-systems.md` — **Environmental readiness integration**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/scoring.md` — **NAV and outcomes**.
- `lat.md/tool-catalog.md` — **Observation and memory**, **Field and animals**, and **Markets and logistics**; `lat.md/tool-plumbing.md` — **Livestock tools** and **Machinery and operations tools**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night storage and herd passes, and the public tool surface are supposed to work, and what a hazard-free feeding program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-poisoned herd and turning a profit. Use a documented fixed seed and the public tool surface. The agent screens every ration and stored lot for hazards, quarantines suspect feed, and reformulates around the risk. It does not optimise gain, breed, or market — hazard screening is the whole edge, and unlike the ration nutritionist it tests the refusal path rather than the mix.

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

1. **Orientation** — use `get_herd_status`, `get_welfare_report`, `get_storage_status`, `get_observation`, and `manage_livestock action=inspect`; verify active feed lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index, and spoilage warnings are visible before feeding.
2. **Triggering** — trace `manage_livestock action=feed` with `inventoryLotId`, integer `quantityKg`, optional `components`, `rationId`, `transitionDays`, and `moldRisk`; verify dangerous ingredients, abrupt switches, species-cross-use, and copper mismatch produce specific outcomes rather than silent acceptance.
3. **Health cuts** — verify feed-time hazard penalties and the Night active-lot downgrade reach herd health, dairy product dumps, and named notices through persisted `feedLot`/`feedQuality` state.
4. **Condition and mortality** — trace reserve quality, condition drift, and daily mortality after hazard exposure; verify the effect persists across ticks and is observable before irreversible head loss.
5. **Quarantine and replacement** — demonstrate the actual public recovery path: select a safe lot through `manage_livestock action=feed`, reformulate with `mix_tmr`, or mitigate stored grain with `manage_storage action=dry|aerate`. Determine whether any public lot-quarantine, hold, or disposal action exists; do not invent one or treat a notice as a physical hold.
6. **Mycotoxin path** — trace `get_storage_status` and `manage_storage` through wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed use, and sale-side quality; verify weather/storage state rather than caller labels drives the outcome.
7. **Profit and repeatability** — complete safe replacement and a second feeding cycle within 365 days; verify avoided health/mortality losses and disposal/mitigation costs reach cash or NAV, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on hazard detection, refusal, and recovery. Specifically verify:

- `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice`, `src/farmbench/engine/livestock-depth.ts#feedHazard`, and `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`; distinguish pure report helpers from the functions the feed handler and tick actually call.
- `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, and `src/farmbench/engine/livestock-reserves.ts#dailyMortality`.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; verify active-lot hazard detection, wet-holding/damp/spoilage/copper checks, health and mortality terms, and first-night notices.
- `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#preSaleStorageRiskView`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, and `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`.
- `src/farmbench/engine/market-system.ts#createMarketSystem` and `src/farmbench/engine/agronomy.ts#createAgronomySystem`; verify Night storage aging and sale-side spoilage consume the same persisted lot truth.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; verify stored-quality and risk readouts agree.
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/registry/storage.ts#storageToolEntries`, and `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; verify exact feed/storage/mix schemas, aliases, phases, and recovery actions.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify hazard and recovery information is agent-visible.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-supplied `moldRisk` and quality labels, kg/bushel/unit integrity, duplicate lot/notice IDs, schema parity, non-destructive rejection, physical hold absence or presence, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration optimisation, breeding, health programmes, or marketing except where a hazard decision directly changes them. The lens is whether feed-hazard screening is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/feed-hazard-auditor-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
Resolved since audit: F1 (High) resolved - `manageLivestock` returns `FEED_HAZARD_REFUSED` with `hazard`/`assay`/enabling tool and unchanged state for moldy or copper-toxic lots; F2 (High) resolved - `moldRisk` derives from `feedSafetyAssay` and takes max(assay, caller), so a clean lot cannot be relabelled to escape the penalty; F3 (Medium) resolved - `feedSafetyAction` is in the provider key table for `manage_livestock` and the tool description names `manage_feed_safety`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) F4 - `FEED_HAZARD_LOT` has no alert projection; `allowHazard`/`allowIncompleteRation`/`rationPolicy` are read by `feedLivestock` but absent from the exported schema; hazard-lot notices are suppressed for damp, spoiled, wet-holding and copper-flagged lots; `mix_tmr` launders hazard and quarantine labels into the mixed lot; feed-safety disposal posts an inverted ledger entry and copper-poisoning head loss posts no livestock write-off.