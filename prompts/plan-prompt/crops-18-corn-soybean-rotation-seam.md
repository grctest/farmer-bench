# Prompt: The corn to soybean rotation seam (two-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a corn year's nutrient draw and continuous-corn penalty handed to the following soybean year as a legume credit**. A single-crop audit cannot see this hand-off, so this prompt traces the cross-crop legacy explicitly.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Crop entities` (absent from this checkout) — crop entity audit contract.
- `lat.md/crops.md#Crop quality and rotation memory` — quality, rotation memory and carry-over.
- `lat.md/land-water.md#Crop history and rotation` — field history and rotation rules.
- `lat.md/nutrient-herd-detail.md#Timing and retention` — nutrient timing and retention across seasons.
- `lat.md/entity-readiness-implementation.md#Scope of the changes` (absent from this checkout) — what cross-cutting entity fixes were implemented.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger and NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **History write** — `withFieldHistory` writes one record per crop year and `cropHistorySequence` and `yearsSinceHistoryCrop` survive the year boundary.
2. **Continuous-corn penalty** — `continuousCornYieldFactor` applies the documented 5, 10 and 15 percent penalties only for consecutive corn and releases when soybean intervenes.
3. **Rotation acceptance** — `rotationAcceptance` and `plantingRotationQuality` give the soybean year a real establishment bonus that a corn-in-a-row year lacks.
4. **Nutrient hand-off** — `settleCropNutrientsAtHarvest` debits corn N/P/K and `cropNitrogenFixationFraction` credits soybean nitrogen so the pool reconciles across seasons without a minted credit.
5. **Repeatability** — repeat corn to soybean to corn twice; missing or out-of-order history fails non-destructively and invariants hold at every hand-off.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/field-history.ts#withFieldHistory`, `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/field-history.ts#plantingRotationQuality` — that history and acceptance are persisted.
- `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` — that penalty, debit and credit are real mechanics.

## 5. Scope guardrails

Keep scope focused on this one entity and the systems that make it work. Do not audit unrelated enterprises except where this entity directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/crops/corn-soybean-rotation-seam/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` and `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` are exported and live in `src/farmbench/engine/observe-alerts.ts` and `src/farmbench/tools/registry/observability.ts`; `src/farmbench/engine/weather.ts#cropCoefficient`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`, `src/farmbench/engine/weather.ts#dailyWeather` and `src/farmbench/engine/weather.ts#weatherYearFor` are newly exported; `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#solarGddModifier` and `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` are current stage authorities.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry/observability.ts`.
Resolved (verified in current source; do not re-report as open):
- The advisory-only legacy stress-helper finding is resolved: `waterStressKyDiagnostics` is called from observation, view and tool paths, so water stress reaches published diagnostics.
- Caller-controlled sale pricing is fixed by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; proposed work orders bind or queue before seed consumption.
- `MULCH_BONUS_CROPS` is in `timing-curves.ts` and consumed at harvest; grain handling resolves to the correct crop profile rather than a missing-profile default.

New symbols: `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` is live from `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/strip-trials.ts#stripTrialAlerts` and `src/farmbench/engine/strip-trials.ts#stripTrialYearReady` are newly exported.
Resolved additionally: `withFieldHistory` bounds history to four rows, the harvest path debits corn removal through `settleCropNutrientsAtHarvest` and banks the soybean legume credit, the continuous-corn 5/10/15% ladder is live via `harvestedYield(..., { fieldHistory, cropId })`, and `FINAL_PLANTING_DAYS` merges canonical RMA profiles.
Remaining caveat: the rotation establishment quality (`plantingRotationQuality`/`withPlantingHistoryQuality`) has no production caller, the flat 40 lb/ac legume credit is decoupled from the settled N balance, and a same-year cover-crop row is replaced by the cash crop in field history; no runtime probe was performed.
