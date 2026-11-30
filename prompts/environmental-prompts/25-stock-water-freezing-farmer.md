# Prompt: The stock-water-freezing farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: stock water freezing** — the way hard freezes lock stock water, cut the drinkable share and block pasture rotation, and how heated troughs and reserve planning rescue the herd. The purpose is to find out whether this narrower winter-water tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Water operations (stock water, troughs, heaters).
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality (thirst tiers, water freeze, mortality).
- `lat.md/weather.md` — hard freezes and freezing days.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — stock-water and trough-heater tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a freeze-resilient water supply is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this water-secure herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches freeze days, computes the frozen share of stock water, installs trough heaters, plans water reserves and shifts rotation off paddocks whose water is locked. It does not run crop irrigation hardware, ration formulation, or marketing — stock-water resilience is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — freeze forecast, stock-water status, drinkable share, reserve cover and paddock water share; does the agent see the freeze threat?
2. **Freeze fraction** — `waterFreezeFraction`, the cut in drinkable share and how the agent learns it.
3. **Water quality and reserves** — `reserveQualityReport`, thirst tiers and freeze-driven mortality.
4. **Heated troughs** — `checkStockWater`, `installTroughHeater`, and whether heater actions mutate water state.
5. **Rotation** — `checkRotation`, `paddockWaterShare`, and whether frozen paddocks actually get rested.
6. **Alerts** — `waterOpsAlerts`, `thermalReserveForHerd`, and whether warnings precede losses.
7. **Profit** — does a fixed-seed 365-day year reward heater and reserve planning and punish frozen water through thirst and mortality, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a water-secure herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-reserves.ts#` (`waterFreezeFraction`, `reserveQualityReport`).
- `src/farmbench/engine/water-operations.ts#` (`checkStockWater`, `installTroughHeater`, `waterOpsAlerts`).
- `src/farmbench/engine/grazing.ts#` (`checkRotation`, `paddockWaterShare`).
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` — does the nightly tick apply freeze effects to reserves and expose the heater opportunity?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do freeze fractions, drinkable share and trough-heater tools surface with enabling tools before thirst kills?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop irrigation, heat intake, ration formulation, or marketing except where a stock-water decision directly changes them. The lens is whether stock-water freeze resilience is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/stock-water-freezing-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/weather.ts#weatherYearFor`.
- Relevant changed files: `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/grazing.ts`.
- Resolved since the matching audit: the published counterfactual lens and partial shared heating authority (`effectiveWaterHeated`) are live; no prior finding is fully resolved.
- Remaining high-priority caveat: [High] the rotation tool defaults `tMinC` to 10 and there is no proactive frozen-water alert.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/stock-water-freezing-farmer/findings-and-fixes.md`.
