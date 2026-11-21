# Agent readiness review (v3) — the lime-and-pH farmer

## Scope

A fresh scenario-readiness audit of FarmBench under one narrow strategy: a pH manager whose edge is correction — testing soil, applying stale-aware lime, and lifting nutrient sufficiency so fertility spending converts to yield. The question is whether this narrow pH tech tree works end-to-end through the public tool surface over a 365-day season, not whether the whole farming life works.

- **In scope:** the four-phase / 365-day clock, the tool registry and public dispatcher, work orders and their settlement, soil/lime/soil-test/VRA engine systems, and the seven-stage loop: orientation → testing → recommendation → application → sufficiency → cost control → profit.
- **Out of scope (per prompt 5):** N-rate management, pest control, irrigation, marketing, the farmer's home life and succession — except where a pH decision directly changes them.

This is a NEW prompt (58); there is no `agent-readiness/lime-ph-farmer/` or `agent-readiness-v2/lime-ph-farmer/` folder to re-run. The related `agent-readiness-v2/precision-agronomy-farmer/` was skimmed for reference only; every finding here was re-derived from current code and seed-1 probes.

## Method

1. Read every non-test `lat.md/*.md` file plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Special attention to `enterprise-economics.md`, `crops.md`, `precision-agronomy.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `observe`-related docs, `simulation.md`, `scheduler.md`, `scoring.md`, `spatial-realism.md`, `information-programs.md`.
2. Skimmed the v2 `precision-agronomy-farmer` audit as related context; did not copy or trust its line numbers.
3. Adopted the persona with fixed seed `1`: `createRun({ seed: '1' })` → `createSession` → `invokeTool` through the public dispatcher; days advanced with the standard `end_phase` ×3 + `end_day` recipe via `advanceDriverDay`. No live model provider was used.
4. Probes were written outside the repo and run with `/workspace/.tools/bun` against the current source. Probes: orientation/soil-status, soil-test + turnaround, `variable_rate_apply` with `productId: 'lime'`, `order_input` + `apply_lime` (whole field and zone-scoped), and two full 365-day seasons (limed vs neglected). Because the `/workspace` 9p mount intermittently returned `EIO`, probes were executed against an identical local copy of the current tree; no source file was modified.
5. Traced every section-3 stage for exposed / reachable / functional behavior and verified each named section-4 symbol in source.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` with line numbers verified this session.

## FRESH bottom line

**What works now:** Soil testing is fully live — `soil_test` charges $15/composite through a balanced ledger posting, records a seeded result with realistic pH/nutrient error, gates it behind 1–3 business days, and surfaces analytes plus warnings through `get_soil_status`/`get_soil_report`. Whole-field liming is genuinely stateful: `order_input` delivers priced lime inventory, `apply_lime` creates a `lime_soil` work order, the scheduler settles it, `applyLimeWorkOrder` consumes inventory, posts the expense, writes `field.lime`, and moves soil pH toward 6.8 (`lat.md/crops.md#Crops and soil#Soil`, `src/farmbench/engine/crop-operations.ts:295`). `phQualityFactor` is wired into daily crop quality and therefore yield (`src/farmbench/engine/agronomy.ts:993-995`). Post-v2, `variable_rate_apply` now accepts management-zone ids under the default ruleset (the v2 `ZONE_NOT_FOUND` blocker is gone), and the soil-test nitrate credit now reaches soil.

**What breaks NOW:** The persona's premise does not hold in the shipped world. The only starting field is loam at **pH 6.5** (`src/farmbench/engine/scenario.ts:373` → `createSoil`, `src/farmbench/engine/soil.ts:162-172`), which is already inside `phQualityFactor`'s neutral band `[6,7]` where the factor is exactly 1 (`src/farmbench/engine/soil.ts:507-514`). There is no acidic field in any opening, so there is nothing to correct; liming moves pH 6.5 → 6.545 (probe) but cannot raise quality or yield. The variable-rate lime path is cosmetic: `variable_rate_apply` records a `lb/ac` "applied" prescription and audit log for `productId: 'lime'` but never calls `applyLime`, posts no ledger entry, consumes no inventory, and leaves pH unchanged (probe: 6.5 before and after). `limeRecommendationTonsPerAcre` is a published helper with **no live caller**, and buffer pH — its key input — is explicitly not measured. Zone-scoped `apply_lime` on management zones crashes the next tick because zone acres are fractional (13.333) and `assertStateInvariants` requires safe-integer work-order acres (`src/farmbench/engine/state/invariants.ts:940-962`). Staleness needs 3 seasons, so it never fires inside a 365-day run. Measured seed-1 outcome: the limed season ended with **lower** NAV and cash than the neglected season. Liming is currently live but cosmetic and strictly loss-making.

## Findings at a glance

| ID | Severity | Status (NEW / still-open / FIXED) | Summary |
|---|---|---|---|
| LIME-1 | Critical | NEW (open) | Opening/only field is pH 6.5, inside the neutral `[6,7]` band; no acidic field exists, so pH correction cannot change `phQualityFactor`. |
| LIME-2 | Critical | NEW (open) | Zone-scoped lime on 3-decimal management-zone acres produces fractional `workOrders.*.acres` and crashes `assertStateInvariants` on the next tick. |
| LIME-3 | High | NEW (open) | `variable_rate_apply` with `productId: 'lime'` is a no-op on soil pH — writes an `lb/ac` "applied" prescription/log, no inventory, no ledger, no `applyLime`. |
| LIME-4 | High | NEW (open) | `limeRecommendationTonsPerAcre` has no live caller and no tool exposes variable-rate lime tons/acre; buffer pH is not measured. |
| LIME-5 | High | NEW (open) | 365-day seed-1 liming run ends with lower NAV and cash than neglect; corrected pH is not rewarded. |
| LIME-6 | Medium | NEW (open) | `get_field_status` and `get_observation` omit pH, soil class, lime history and staleness; the agent's main observation loop is blind to pH. |
| LIME-7 | Medium | NEW (open) | `get_management_zones`/`get_zone_detail` report zero zones under `standard` despite a precision-grid test building three management zones. |
| LIME-8 | Medium | NEW (open) | `LIME_STALE_SEASONS = 3` cannot elapse within one 365-day run; "stale-aware" correction never triggers in the scored horizon. |
| LIME-9 | Medium | NEW (open) | Spreader-capability gate is optional; omitting `spreaderId` yields full pH credit with only a provisional warning. |
| LIME-10 | Medium | NEW (open) | `applyLimeWorkOrder` matches inventory by hardcoded `'lime'` while work-order creation accepts any soil-amendment-per-ton product — latent settlement crash. |
| LIME-11 | Low | NEW (open) | Soil-class yield multiplier and `phQualityFactor` are independent; liming cannot lift the class-B 0.85 ceiling drag. |

Severity legend: **Critical** = blocks the strategy's core value or hard-crashes a run; **High** = a core stage is a no-op or the strategy is unprofitable; **Medium** = degraded observability, unreachable helper, or a horizon/provisional limitation; **Low** = advisory or latent hazard.

## Document map

| Document | Stage / topic |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — pH, class, lime history per field |
| [stage-2-testing.md](stage-2-testing.md) | Testing — composite cost, conditions, turnaround, results |
| [stage-3-recommendation.md](stage-3-recommendation.md) | Recommendation — variable-rate lime tons/acre from zones |
| [stage-4-application.md](stage-4-application.md) | Application — lime settling, staleness, class interaction |
| [stage-5-sufficiency.md](stage-5-sufficiency.md) | Sufficiency — pH factor converting nutrients into growth limits |
| [stage-6-cost-control.md](stage-6-cost-control.md) | Cost control — lime/testing/application spend vs yield gain |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day seed-1 reward/punishment |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |
