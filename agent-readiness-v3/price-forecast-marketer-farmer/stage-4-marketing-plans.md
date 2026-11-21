# Stage 4 — Marketing plans

## Intended behavior

The agent should record a plan, have it graded against outcomes, and re-plan when variance appears. `lat.md/marketing-channels.md#Marketing plans` names `createMarketingPlanRecord` (stores a plan) and `evaluateMarketingPlan` (scores it), and `lat.md/finance.md#Lifecycles and reports` says reports derive from the same postings. The tool catalog points to `infoAdviceToolEntries`/`infoValueToolEntries` for the information economy (`lat.md/tool-catalog.md#Info, compliance, and systems`), with the actual handlers in `src/farmbench/tools/registry/info-economy.ts` and aliases in `info-value.ts`.

## What works now

- `createMarketingPlanRecord` validates crop ids, non-empty crop list (max 15), strategy in `spot|forward|hta|basis|mixed`, non-negative acres/percentages and positive target price, and assigns a monotonic revision from the previous plan (`src/farmbench/engine/marketing-plan.ts:67-101`).
- `evaluateMarketingPlan` grades coherence against planted acres from `state.fields`, applies a sale-share sanity term and a strategy/contract-share mismatch penalty, ages the score if the plan is from a prior year, and returns a crop-level breakdown plus a grade in `coherent|partial|stale|contradictory` (`src/farmbench/engine/marketing-plan.ts:126-198`).
- Both `record_marketing_plan` and its alias `set_marketing_plan` are registered; the alias reuses the same handler definition (`src/farmbench/tools/registry/info-value.ts:27-63`). Probe B filed a plan through each and read it back with `get_marketing_plan`.
- Re-planning works: probe B revisions advanced 1 → 2 → 3 when the same plan was re-filed and then changed from `spot` to `forward` with a new contract share, and the stored notes/plan updated. There is no one-plan-per-year lock here, unlike `recordFarmPlan`.
- The plan writes both the info seam (`infoNetwork.marketingPlan`) and the top-level `marketingPlan` state view (`src/farmbench/tools/registry/info-economy.ts:966-976`).
- `get_marketing_plan` returns the plan plus a fresh evaluation at call time (`src/farmbench/tools/registry/info-economy.ts:983-1003`), so later planting changes the grade without re-filing.

## What is broken or missing now

- **PFM-03 — the primary tool's provider schema cannot express a plan.** `parseMarketingPlanCrops` reads `input['crops'] ?? input['targets']` (`src/farmbench/tools/registry/info-economy.ts:167-175`), but the generated provider-facing `inputSchema` for `record_marketing_plan` omits both `crops` and `targets` (`src/farmbench/tools/input-schema-fallbacks.json`, tool key `record_marketing_plan`), while the alias `set_marketing_plan` includes them. Probe B confirmed the omission by inspecting `exportToolSchemas()`. The dispatcher still accepts the call because `validateToolArgs` uses the permissive `validationInputSchema` for generated schemas (`src/farmbench/runner/tool-validation.ts:39-46`, `src/farmbench/tools/registry.ts:384-403`), so this is a **schema-driven native caller** failure, not a text-caller failure: an agent restricted to the published schema cannot construct a valid plan request through the primary tool and must discover the alias.
- **Plan evaluation is acreage coherence, not price/timing variance.** `evaluateMarketingPlan` never reads `targetPriceCentsPerUnit`, realized sale prices, report-day steps, or forecast errors (`src/farmbench/engine/marketing-plan.ts:126-198`). A plan that nails target prices but plants the wrong acres grades 'stale'; a plan that mistimes every sale but matches acreage grades 'coherent' (probe B: a day-1 plan with no crop planted scored 35 `stale` purely from acreage math). For a forecast-driven seller this is the wrong outcome axis.
- No variance/replan alert is emitted: `farmPlanVariance` (`src/farmbench/engine/farm-plan.ts`) covers whole-farm cash plans, not marketing plans, and `buildObservation` adds no marketing-plan-variance alert.

## Exact fixes

1. Add `crops` and `targets` (array) to the `record_marketing_plan` entry in `src/farmbench/tools/input-schema-fallbacks.json`, mirroring the `set_marketing_plan` key set, and add a regression assertion in the tool-schema migration check so the two entries cannot diverge.
2. Extend `MarketingPlanEvaluation` with a realized-price/timing section: compare each crop's `targetPriceCentsPerUnit` to the settled spot price on its actual sale day(s) and to the report-day step for that crop, then expose a `priceVarianceCentsPerUnit`/`timingGrade` alongside `coherenceScore` (`src/farmbench/engine/marketing-plan.ts:103-198`). This needs a bounded record of settled sale prices by crop/day; reuse the ledger or add a small seam rather than trusting caller values.
3. Add a `marketingVariance` alert to `buildObservation` when a plan's timing grade falls below threshold, naming `set_marketing_plan` as the replanning tool (`src/farmbench/engine/observe.ts:937` alert composition).
