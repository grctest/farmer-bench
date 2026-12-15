# Prompt: postharvest lines (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` processing/postharvest line (Postharvest)**. The question is whether **this one line** is simulated end to end: build capital, real batch processing and lot minting, shelf-life spoilage, the engine-controlled sale price and gate, postharvest interaction, observation and economics. `MAX_POSTHARVEST_LINES = 8` and `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` bound the postharvest chain.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crop-operations.md` — Value-added processing; Specialty post-harvest and protected cultivation.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — Direct channels and settlement.
- `lat.md/machinery-labor.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — Capital, Night and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Processing and sales tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for postharvest lines is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season operating a Postharvest line. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent builds the line, processes a real raw lot, watches shelf life, sells through `sell_direct`/`sell_product` and verifies the price is engine-controlled. The line is capital and lot state, not a marketing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for postharvest lines

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these processing line-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and line profile.** The postharvest lines are `wash_pack`, `hydro_cooler`, `forced_air_cooler` and `grader_sizer`, with per-line capital and throughput in `POSTHARVEST_LINES`. Verify `POSTHARVEST_LINES` loads each id, `MAX_POSTHARVEST_LINES = 8` bounds the record set (not `MAX_PROCESSING_LINES = 6`), `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a processing window rather than a shelf life, and that `get_postharvest_status` exposes the line state.

2. **Build and capital.** Verify `buildPostharvestLine` charges line-specific¢ from state, creates a NAV-bearing structure with an idempotence guard, and that a failed build posts nothing.

3. **Batch processing and lot minting.** Verify `processHarvestLot` draws a real raw lot, applies the line's trim loss, mints a `-GRADED` lot with `<lot>-GRADED` ids and lot-unit quantities, and that a caller cannot set the quantity, grade or price.

4. **Shelf life and spoilage.** Verify `advancePostharvestNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 7-day graded shelf life (`POSTHARVEST_GRADED_SHELF_LIFE_DAYS`), so an old lot visibly loses value.

5. **Sale gate and price authority.** Verify `gradedLotPriceCentsPerKg`/`gradedLotSaleGate` (for `-GRADED` lots) and `finishedGoodPriceCentsPerKg`/`finishedGoodSaleGate` (for `processed_*` lots) are the only authority, that `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and that every outlet enforces the same gate.

6. **Postharvest interaction.** Verify the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the batch rather than a caller label.

7. **Observation and alerts.** Verify `get_postharvest_status`, `buildObservation` and spoilage alerts disclose capacity, batches, age, shelf life and the next enabling tool (`process_harvest_lot`, a sale).

8. **Failure modes and recovery.** Enumerate insufficient raw lot, the eight-line postharvest cap, a caller-supplied price, a stale lot, a blocked lien sale and a duplicate batch. Verify each rejection is specific, non-destructive and recoverable without minting cash or lots.

9. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` through line-specific¢ capital, processing labour, spoilage and the grade-dependent¢/kg sale, repeat a second season to prove lines and stock persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#buildPostharvestLine`, `#processHarvestLot`, `#advancePostharvestNight` — that `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` is a bounded, priced, NAV-bearing line with real batch state.
- `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`, `#finishedGoodSaleGate`, `#gradedLotPriceCentsPerKg`, `#gradedLotSaleGate`, `src/farmbench/tools/registry/market-channels.ts#sell_direct`, `src/farmbench/tools/registry/markets.ts#sell_product` — that price and sale gates are caller-proof at every outlet.
- `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`, `src/farmbench/engine/scoring.ts#computeNav` — that raw quality reaches the batch and the line contributes NAV once.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that lots, shelf life and cash survive the tick.

## 5. Scope guardrails

Keep scope on the single `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` line and its lots. Audit crops, labour, bins and buyers only where a processing action directly depends on them. For `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer`: `MAX_POSTHARVEST_LINES = 8` and `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` bound the postharvest chain.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/processing/postharvest-lines/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`.
Changed files: `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/infrastructure-assets.ts`.
Resolved in current source (do not re-report as open):
- PH-02/PH-04 drift is resolved: `postharvestProduceGrade` and `harvestGradeForCrop` stamp grade from lot/crop state with no caller price argument.
- `VALUE_ADDED_PENDING_EXPIRY_DAYS` now drives the pending spoilage alert.
Remaining caveats: PH-01 is not addressed in current source - `gradedLotSaleGate` runs only at `sell_direct` and the community outlet, not at spot/elevator/logistics; line condition remains dead state (PH-06); and economics were not runtime-probed.
