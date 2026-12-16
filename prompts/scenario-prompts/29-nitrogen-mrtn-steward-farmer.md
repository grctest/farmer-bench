# Prompt: The nitrogen-MRTN steward farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a nitrogen-efficiency specialist** whose edge is fertility math — MRTN-based corn rates, soybean and legume credits, fall-anhydrous timing rules, uptake-shaped demand, and harvest export accounting. The purpose is to find out whether this narrower nutrient tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crops.md` — Soil, Nutrients and fertilizer, Crop development, Yield and harvest; `lat.md/crop-operations.md` — Nutrient uptake and settlement, Quality grading.
- `lat.md/nutrient-herd-detail.md` — Uptake shapes, Recommendations, Timing and retention.
- `lat.md/precision-agronomy.md` — Soil testing, Variable rate; `lat.md/environmental-systems.md` — Manure application, Environmental readiness integration.
- `lat.md/weather.md` — Daily weather, Field weather; `lat.md/scheduler.md` — Work orders, Scheduling loop, Carry-over and resume.
- `lat.md/tool-catalog.md` — Observation and memory, Field and animals; `lat.md/tool-plumbing.md` — Work-order variants; `lat.md/tool-domains.md` — Work-order tools, Schema fallbacks, Argument normalization.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a nitrogen-steward operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fertility-precise farm and turning a profit. The agent soil-tests, applies MRTN-guided N with legume and nitrate credits, respects fall-anhydrous and wet-spring timing rules, and accounts for harvest export so pools are not overdrawn. It does not chase varieties, trade grain, or run livestock — nitrogen math is the whole edge, and unlike organic or regenerative audits it uses conventional fertilizer economics, not certification premiums. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_field_status` (`*`), `get_soil_status`/`get_soil_report` (`*`), `get_nutrient_status` (`*`), and `get_nitrogen_balance` (`*`): verify soil N/P/K, nitrate versus total N, pH, lime status, mineralization/denitrification, and credit-relevant history are distinguishable before choosing a rate.
2. **Guidance** — `get_corn_mrtn_n_rate_band` (`*`) with `previousCropId` and optional `field_id`, plus `get_soybean_nitrogen_guidance` (`*`). Trace corn-after-soybean versus corn-after-corn bands, embedded soybean credit, alfalfa bands, cereal-rye immobilization, and which credits are merely reported versus actually subtracted.
3. **Application** — `soil_test` (`*`) for standard/precision-grid sampling and delayed results; `order_input` (`M/A/E`) for catalog fertilizer; `fertilise_field` (`M/A/E`) for product/rate/acres and staged N; `apply_lime` (`M/A/E`) for pH. Verify nutrient-basis conversion, inventory reservation/consumption, machine/operator activation, cash posting, and no caller-supplied nutrient credit or pool overwrite.
4. **Timing** — trace fall-anhydrous soil-temperature blocks, wet-spring retention, nitrate-credit decay, split-N efficacy, incorporation, and top-dress cutoffs from public arguments into persisted application records and completion. Verify rejected orders do not mutate soil or inventory and queued orders revalidate timing when activated.
5. **Uptake and export** — follow beta-shaped demand through `createAgronomySystem`, `applyCropNutrientUptake`, quality/protein response, `harvest_field` (`*`), and `settleCropNutrientsAtHarvest`. Verify harvest export is capped by available pools, legume fixation and losses reconcile, and the same persisted nutrient truth reaches observations and sale quality.
6. **Manure overlap** — only where the recorded opening makes it reachable, trace `apply_manure` (`*`) through species/profile units, `calculateManureNutrients`, incorporation/volatilization, setbacks/winter flags, soil pools, and compliance records. Otherwise document the reachability limit without adding a livestock enterprise; compare any manure credit with the MRTN readout to prevent double counting.
7. **Profit** — determine whether the recorded 365-day year rewards right-rate, right-time nitrogen and punishes over-application through cost, loss, and quality. Separate technical support from persona economics, repeat a second application/harvest cycle, and verify terminal nutrient mass balance, ledger, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, and `src/farmbench/tools/registry/manure.ts#manureToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Recommendation truth: `src/farmbench/engine/nutrient-recommendations.ts#cornMRTNNitrogenBand`, `src/farmbench/engine/nutrient-recommendations.ts#cornNitrogenRecommendation`, `src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance`, `src/farmbench/engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_BAND`, `src/farmbench/engine/nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS`, and `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`; reconcile tool output with the exact recommendation used by the fertilizer work-order builder.
- Timing and demand: `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`, `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`, `src/farmbench/engine/nutrient-timing.ts#nitrateCreditDecay`, `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`, `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, and `src/farmbench/engine/nutrient-demand.ts#betaUptakePeak`; search callers through agronomy and completion.
- Product, soil, and test units: `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `src/farmbench/engine/fertilizer.ts#isFertilizerProductId`, `src/farmbench/engine/soil.ts#applyNutrients`, `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/soil.ts#nutrientSufficiency`, `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa`, `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `src/farmbench/engine/soil.ts#nutrientMassBalance`, `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`, and `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit`; check lb/ac versus kg/ha, product units, delayed/invalidated results, and unique test IDs.
- Uptake, export, and manure: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `src/farmbench/engine/manure-application.ts#manureIncorporationTiming`, and `src/farmbench/engine/manure-application.ts#manureVolatilizationLossFraction`; verify one nutrient ledger and no duplicated manure/legume/test credit.
- Observation and durability: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify pending tests, timing blocks, pool balances, and mass-balance failures survive truncation, the next tick, and year rollover.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage systems, pest control, irrigation hardware, or marketing except where a nutrient decision directly changes them. The lens is whether fertility math is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/nitrogen-mrtn-steward-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/soil.ts#runoffForField`.
Changed files: `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/observability.ts`.
Resolved since audit: the MRTN read tool is registered and reachable (`get_corn_mrtn_n_rate_band` in `src/farmbench/tools/registry/observe.ts`), and `nitrateCreditDecay` has live callers in the work-order builder; the soybean/alfalfa credit-band constants remain unwired.
Still open (High): N29-R1 - no caller builds a fall plan, so `fallPlan` is accepted-but-ignored and the fall-adjusted rate is unreachable.
Still open (Medium): V29-04 - the MRTN readout and the fertilizer builder compute the nitrate credit differently (the readout uses growing-stand-aware `soilTestNitrateCredit`, the builder always decays), so the agent cannot reproduce the builder's final credited rate.
