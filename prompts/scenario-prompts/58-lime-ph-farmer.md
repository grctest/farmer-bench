# Prompt: The lime-and-pH farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a pH manager** whose edge is correction — testing soil, applying stale-aware lime, and lifting nutrient sufficiency so fertility spending actually converts to yield. The purpose is to find out whether this narrower pH tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/enterprise-economics.md` — Varieties and soil grading.
- `lat.md/crops.md` — Soil; Crop development; Nutrients and fertilizer; Tillage strategy and field plans.
- `lat.md/precision-agronomy.md` — Soil testing; Variable rate.
- `lat.md/crop-operations.md` — Nutrient uptake and settlement; Operation handlers.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/scheduler.md` — Work orders; Capacity; Scheduling loop.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a corrected-pH operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this sweet-soil farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tests pH, applies lime before it goes stale, uses variable-rate lime where it pays, and verifies sufficiency gains. It does not manage N rates, pests, or markets — pH correction is the whole edge, and unlike the nitrogen steward it tests the amendment that makes all other fertility work.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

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

1. **Orientation** — use `get_field_status` (`*`), `get_soil_report`/`get_soil_status` (`*`), and `get_nutrient_status` (`*`) to read pH, soil class, nutrient pools, lime status/history, and sufficiency. Verify that stale-lime and pH reads come from persisted field state.
2. **Testing** — use `soil_test` (`*`, mutation blocked during non-interactive Night) with `field_id`/`fieldId`, `sampling_mode`/`samplingMode` (`standard` or `precision_grid`), and optional `zone_id`/`zoneId`. Verify composite cost, sampling conditions, seeded results, 1–3 business-day turnaround, result availability, nitrate credit, and zone/prescription creation.
3. **Recommendation** — use `recommend_lime` (`*`) with `field_id`/`fieldId`, required `targetPh`, and optional `bufferPh`; compare its per-zone t/ac output with precision-grid prescriptions. `variable_rate_apply` returns an `UNSUPPORTED_PRODUCT` result line for lime and redirects to `apply_lime`; it does not settle a lime prescription.
4. **Application** — order lime through `order_input` (`M/A/E`), then use `apply_lime` (`M/A/E`) with `field_id`/`fieldId`, `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`/`tons_per_acre`, optional `zoneId`/`zones`, `spreaderId`, and machine/operator inputs. Verify inventory reservation, queueing, `applyLimeWorkOrder` → `applyLime`, stale-season aging, and the fixed class ceiling: `soilClassYieldMultiplier` is separate from `phQualityFactor`.
5. **Sufficiency** — trace `phQualityFactor` and `nutrientSufficiency` through `createAgronomySystem` into growth and yield, then read `get_nutrient_status` and `get_field_status`. Verify that pH changes alter persisted soil and production rather than only a recommendation response.
6. **Cost control** — reconcile soil-test, lime purchase, spreader/machine/operator, fuel/wear, and queued-order costs against `get_field_budget` (`*`) and actual yield. Treat caller-authored budget figures as assumptions, not proof of return.
7. **Profit** — measure corrected-pH sufficiency and yield against spend across the season and a second application cycle. A three-season staleness window may exceed the 365-day horizon; report that separately from technical support and do not infer profitability from seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`, `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`, and `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; check `soil_test`, `recommend_lime`, `variable_rate_apply`, `apply_lime`, aliases, phases, and the lime rejection/redirect.
- `src/farmbench/engine/soil.ts#createSoil`, `src/farmbench/engine/soil.ts#applyLime`, `src/farmbench/engine/soil.ts#phQualityFactor`, and `src/farmbench/engine/soil.ts#nutrientSufficiency` through `src/farmbench/engine/agronomy.ts#createAgronomySystem`; verify the exact quality channel and no double application.
- `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS`, `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `src/farmbench/engine/soil-grading.ts#limeStalenessYieldFactor`, and `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor`; separate class ceiling, pH sufficiency, and lime staleness.
- `src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`, `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays`, `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays`, `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions`, and `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw`; verify completed-result gating and nitrate-credit timing.
- `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`, `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationsByZone`, `src/farmbench/engine/soil-variable-rate.ts#applyVariableRatePrescription`, and `src/farmbench/engine/soil-variable-rate.ts#applyVariableRateToField`; identify which functions feed recommendations versus live application.
- `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, and `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`; trace inventory debit, queue promotion, spreader capability, and soil mutation.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted target/buffer pH and rates, t/ac versus lb/ac, zone acres and inventory units, duplicate test/prescription/order IDs, stale-season/year-boundary behavior, rejected-order rollback, queue-time charging, and recovery through `order_input`, `activate_work_order`, or a compatible spreader.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nitrogen rates, pest control, irrigation, or marketing except where a pH decision directly changes them. The lens is whether liming is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/lime-ph-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/tools/registry-work-order-lime.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-orders.ts`.
Resolved since audit: LP-01 (High) - `soil-grading.ts` now sets `LIME_AUDIT_HORIZON_DAYS=365` and `LIME_STALE_DAYS_WITHIN_HORIZON=274`, with `PAYBACK_BEYOND_HORIZON` disclosure.
Still open (Medium): LP-02 - VRA lime is redirected to `apply_lime` and cannot settle as one zone plan; LP-03 `recommend_lime`/`apply_lime` lack a completed-soil-test precondition.
