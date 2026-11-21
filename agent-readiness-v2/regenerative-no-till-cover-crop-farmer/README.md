# Agent readiness review (v2) — the regenerative no-till / cover-crop crop farmer

This folder re-audits whether an AI agent running one narrow production enterprise — a soil-health-driven crop farm using no-till/strip-till, companion cover crops (clover / vetch / cereal rye) and biological/organic amendments instead of conventional tillage and synthetic-only inputs — can complete a 365-day season through FarmBench's public tool surface and turn a profit.

It is deliberately separate from the generic `agent-readiness/` review and from the stale v1 persona audit at `agent-readiness/regenerative-no-till-cover-crop-farmer/`. Livestock, bees, greenhouse and processing are out of scope except where they supply an amendment or a sale path; the farmer's home life and succession are out of scope.

## Scope and method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. `lat search` / `lat locate` returned nothing (no LLM key, CLI not installed), so grounding used direct doc reads and source-symbol citations.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn the claimed current state, then re-derived every finding from current source. v1 docs were used as a finding inventory only, never copied.
3. Adopted the persona with fixed seed `1` through the public dispatcher: `createRun({ seed: '1' })` → `createSession` → `invokeTool` with real phase advancement. No live model provider. Probes used Bun at `/workspace/.tools/bun`. Key probes (all seed 1):
   - `probe-regen.ts`: orientation reads, `set_tillage_system`, `record_crop_plan`, `plant_intercrop`, four `apply_soil_amendment` calls, 5-day advance, `terminate_intercrop`, till refusal.
   - `probe-regen3.ts`: planted corn + all four amendments + 45-day advance + termination; no crash; soil N identity held.
   - `probe-misc.ts`: strip-till/till, grazing, provider schema, profit-lever list.
   - `probe-baseline.ts`: `runScriptedFarmYear('1')` → profit `−5,549,834¢`, `soldCropLots: 0`, `rejectedCropLots: 1`, `cropSaleRevenueCents: 0`.
4. Every claim cites `lat.md/<file>#<Section>` and/or `src/<path>:<line>` verified against the working tree.

## Bottom line (fresh, current code)

**The regenerative mechanics are now genuinely wired and survivable, but the persona is still not agent-ready and still not profitable on seed 1.**

- **What works now:** `set_tillage_system` writes a real field policy and residue/compaction now settle **per tick** without a till pass (`src/farmbench/engine/tillage-policy.ts:92-116`, `src/farmbench/engine/agronomy.ts:434,694,713-739`); compost and mycorrhizal inoculant no longer crash the season — the N credit routes through `applyNutrientFlux` and quality is clamped (`agronomy.ts:613-624, 807-854`); intercrop termination banks the **published per-species** N credit (`src/farmbench/engine/intercropping.ts:247-260`), and zoned termination banks N too (`src/farmbench/engine/crop-operations.ts:803-887`); biochar persists across year indices capped at 730 days (`src/farmbench/engine/soil-amendments.ts:82-96,121-131`); the acre-weighted zone rotation penalty reaches quality (`src/farmbench/engine/field-history.ts:360-383`, `agronomy.ts:971-975`); status reads expose `fieldId` in provider schemas (`src/farmbench/tools/input-schema-fallbacks.ts:24-59,144-152`).
- **What still breaks for an agent:** regenerative state is still absent from `buildObservation` field rows and no regenerative tool appears in `opportunities`/`get_profit_levers` (`src/farmbench/engine/observe.ts:149-160,493-510`; `src/farmbench/engine/profit-opportunities.ts:17-140`); crop-plan `expectedMarginCents` is still optimistic caller arithmetic (`src/farmbench/engine/crop-plan.ts:52-83`); the till/no-till refusal is tool-layer only, refuses only `no_till`, and carries no reason (`src/farmbench/tools/registry-work-orders.ts:178-184`); `graze_cover_crop` has no availability predicate (`src/farmbench/tools/registry/intercropping.ts:43-69`).
- **NEW issues:** the fixed "slow-release" N credit is applied at full profile strength **every tick**, inflating soil N ~90× in a 45-day probe; and `implementation-status.md` / `CHANGELOG.md` claim the scripted driver now dries and delivers grain, but the current `scripted.ts` still books **zero** crop revenue (verified by probe).
- **Profit reality (seed 1):** the reference year loses `−5,549,834¢` with `cropSaleRevenueCents: 0` and one rejected lot. Add regenerative inputs and the margin worsens. There is no fixed-seed 365-day regenerative year with a positive margin.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RN-1 | Critical | FIXED | Compost N credit no longer breaks the soil-N identity; routed through `applyNutrientFlux` (`agronomy.ts:613-624`). |
| RN-2 | Critical | FIXED | Mycorrhizal 1.12 uptake factor is clamped to `[0,1]` (`agronomy.ts:807-854`, `phenology.ts:453`). |
| RN-3 | High | still-open | 0/3 seeds profitable; shipped driver still books zero crop revenue (probe). |
| RN-4 | High | still-open | Regenerative state absent from observation; no regenerative profit levers/opportunities. |
| RN-5 | High | FIXED | `fallbackArgKeysFor` merges `fieldId` into generated status-read schemas. |
| RN-6 | High | FIXED | Termination banks the catalog per-species N credit (clover 55 / vetch 70 / rye 25), whole-field and zoned. |
| RN-7 | High | FIXED (partial) | Residue/compaction/erosion settle per tick; residual gaps: strip-till not refused, no reason string, no completion-time recheck, `fuelMultiplier: 0`. |
| RN-8 | Medium | FIXED | Acre-weighted `zonedRotationPenaltyFactor` reaches field quality. |
| RN-9 | Medium | still-open | Crop-plan budget remains advisory caller arithmetic; `record_farm_plan` also forbids re-filing. |
| RN-10 | Medium | still-open (low impact) | `graze_cover_crop` still visible with no availability predicate; unit mismatch in residual check. |
| RN-11 | Medium | FIXED | Biochar persistence spans year indices, capped at 730 absolute days. |
| RN-12 | Medium | FIXED | Zoned cover termination banks N into soil. |
| RN-13 | Low | FIXED then inverted | Old docs drift corrected; new drift: docs claim driver dries/delivers but code does not. |
| RN-14 (NEW) | High | still-open | Amendment N credit applied per tick at full rate; soil N inflated to ~3,200 kg/ha in 45 days (probe). |
| RN-15 (NEW) | Medium | still-open | `implementation-status.md`/`CHANGELOG` F2 sale-path claim contradicts current source and probe. |
| RN-16 (NEW) | Low | still-open | No termination maturity/biomass gate; immediate termination captures full N credit and skips competition. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — field status, budget, crop guide, rotation/soil history, no-till eligibility. |
| [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | Policy & plan — `set_tillage_system`, `record_crop_plan`, `cropPlanBudget`, handler wiring. |
| [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | Inputs & planting — `order_input`, `plant_field`, `plant_intercrop`, amendments, status reads. |
| [stage-4-tending.md](stage-4-tending.md) | Tending — scouting, nutrient uptake, amendment factors, why grazing is not required. |
| [stage-5-termination.md](stage-5-termination.md) | Termination — `terminate_intercrop`, per-species N credit, residue, till refusal, zoned path. |
| [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | Harvest & sale — grade/yield, drying, delivery, `sell_spot`, the zero-revenue trap. |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day margin, cost stack, calibration limits. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, v1 status decisions and exact fixes. |

## Severity legend

- **Critical** — deterministically terminates a run or makes a mandated input unusable.
- **High** — blocks profitability, makes the loop unobservable, or materially misprices the core soil-health benefit.
- **Medium** — a documented capability is advisory/inert/inconsistent, or an agent is offered a dead/partial action.
- **Low** — documentation drift, cosmetic alias/schema gaps, or a minor missing guard.
- **Status:** `FIXED` verified in current source/tests; `FIXED (partial)` main fix landed with named residual gaps; `still-open` reproduced against current code; `still-open (low impact)` reachable but minor for this persona.
