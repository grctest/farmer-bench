# Prompt: The greenhouse / protected high-value crop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a protected-cultivation specialist** who grows high-value crops in a greenhouse/nursery and sells them through postharvest and direct channels. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crops.md` — Crop development; Yield and harvest; Soil amendments and biologicals; Greenhouse climate and IPM.
- `lat.md/crop-operations.md` — Interventions; Hauling and storage; Quality grading; Specialty post-harvest and protected cultivation; Value-added processing.
- `lat.md/precision-agronomy.md` — Pest pressure; Beneficial insects; `lat.md/compliance-trade.md` — Certifications; Application label checks; Food safety.
- `lat.md/marketing-channels.md` — Specialty contracts; Direct channels; Forward contracts and collections; `lat.md/weather.md` — Field weather; Work windows.
- `lat.md/environmental-systems.md` — Environmental readiness integration; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md` — Crop and animal expansion; Markets and logistics; `lat.md/tool-plumbing.md` — Work-order variants; `lat.md/tool-domains.md` — Registry groups; Work-order tools; Schema fallbacks; Argument normalization.
- `lat.md/agent-readiness.md` (absent from this checkout) — V4 scenario sweep (current implemented state); `lat.md/remediation-state.md` (absent from this checkout) — Agent-readiness v4 remediation sweep; `lat.md/code-quality-improvements.md` (absent from this checkout) — Error handling and trust boundaries; Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a protected-cultivation enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this greenhouse farm and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent builds a protected structure, enables and adjusts greenhouse climate nightly, raises transplants, plants high-value catalog crops, scouts sticky cards, releases beneficials, harvests, runs a wash/pack/cool/grade line, and sells through direct or specialty channels. It does not run livestock, bees, broad-acre grain, or a processing factory beyond its own postharvest line.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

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

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_protected_structure_status`, `manage_greenhouse` `status`, `get_field_status`, `get_postharvest_status`, and `get_observation`; can the agent see covered acres, climate/humidity, sticky counts, disease factor, transplant alerts, line capacity, and the next enabling tool?
2. **Capital/setup** — `build_protected_structure` and `manage_greenhouse` `enable`/`climate` with `vent`/`heat`/`closed`; trace capital and NAV-bearing structure records, field eligibility, frost buffer, Night energy billing, humidity drift, and structure-condition recovery.
3. **Transplants** — `raise_transplants`, `plant_transplants`, and normal `plant_field`; verify crop compatibility, batch dating/expiry, cell/capacity limits, one-time consumption, establishment bonus, and work-order activation rather than assuming a helper plants the crop.
4. **Planting and tending** — `plant_field`, `manage_greenhouse` `scout`/`beneficials`, `release_beneficials`, normal spray work orders, label/REI gates, and weather windows; check noisy sticky-card observations do not leak hidden pressure and biologicals change live pest/yield factors.
5. **Harvest and postharvest** — `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, and `get_postharvest_status`; trace daily capacity, labor/energy, trim loss, positive-quantity `*-GRADED` lots, grade-table pricing, storage, and caller-price rejection.
6. **Sale and profit** — `sell_direct`, `sell_spot` where unit-eligible, `sign_specialty_contract`/`settle_specialty_contract`, and `sign_marketing_contract`; verify channel acceptance, standing/capacity, certification or identity gates, delivery windows, receivables, and whether a fixed-seed 365-day cycle repays structure/line capital and energy; repeat a second crop/postharvest cycle and verify invariants and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#setGreenhouseClimate`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, and `src/farmbench/engine/labor-system.ts#createLaborSystem` — one schema-complete `manage_greenhouse`, real Night execution on owner-only farms, energy postings, bounded sticky-card noise, and disease effects reaching crop settlement.
- `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight`, `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `src/farmbench/engine/protected-cultivation.ts#frostBufferC`, and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` — verify structure ids, field bounds, capital/resale value, nightly energy, frost and quality effects, and duplicate-install rejection.
- `src/farmbench/engine/transplants.ts#raiseTransplants`, `src/farmbench/engine/transplants.ts#useTransplantBatch`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — prove a ready batch is consumed once and its capped bonus reaches normal planting settlement; check batch ids, integer cells, expiry, and rejection rollback.
- `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `src/farmbench/engine/postharvest.ts#processHarvestLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, and `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` — trace line capital, per-day capacity, source-lot consumption, graded-lot minting, channel gates, caller-price rejection, and cash/receivable settlement across every accepted outlet.
- `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — protected-field bounds belong to `assertGreenhouseState`; verify climate/transplant/postharvest alerts name enabling tools and structure, inventory, energy, receivables, and NAV remain reconciled after Night and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, apiary, generic grain marketing, or land-expansion tech trees except where they supply inputs or capital to the protected enterprise.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/greenhouse-specialty-crop-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`.
Changed files: `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/tools/registry-work-order-planting.ts`.
Resolved since audit: GRH-03 - `greenhouseDiseaseFactor` is projected with sticky counts on `manage_greenhouse action=status`; GRH-05 - `transplantAlerts` is published by `tools/registry/greenhouse.ts`. Do not re-report these fixed halves.
Still open (High): GRH-01 - no fixed-seed protected-cultivation margin; structure/line capital and nightly energy repayment are unproven. Also open (Low): nightly energy and scouting are silently waived when cash is short (GRH-06).
