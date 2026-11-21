# Prompt: The combine-settings farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a harvest-loss minimalist** whose edge is machine tuning — concave, fan, speed, header choice, and rock avoidance to put every possible bushel in the tank. The purpose is to find out whether this narrower harvest-execution tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Harvest losses and field history (combine settings, headers, rock ingestion), Yield and harvest.
- `lat.md/machinery-labor.md` — Machinery wear (rotor loss, cracked grain, cold starts, axle limits), Fuel and logistics.
- `lat.md/crops.md` — Yield and harvest (grade, moisture into inventory).
- `lat.md/weather.md` — Work windows (harvest-day suitability).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — harvest and machinery tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a loss-minimal harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this loss-obsessed harvest and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tunes combine settings per crop and condition, matches headers to crops, avoids rock damage and downtime, and harvests inside work windows. It does not market grain, dry beyond field timing, or hire custom crews — machine tuning is the whole edge, and unlike the harvest-logistics farmer it optimises the iron rather than the crew.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_machinery_status`; does the agent see machine condition, settings, and harvest readiness?
2. **Machine readiness** — service intervals, breakdown hazard, repair quotes/parts/downtime, grounded machines, cold-start risk.
3. **Settings** — concave/fan/speed loss pricing, rotor loss and cracked-grain dockage.
4. **Header and rocks** — header-mismatch loss, rock ingestion damage and downtime.
5. **Timing** — harvest-day suitability, moisture-coupled loss, shatter rules.
6. **Settlement** — graded lots into inventory reflecting loss-adjusted yield.
7. **Profit** — does a fixed-seed 365-day year reward tuned machines and punish wrong headers and rocks through saleable bushels, or is tuning cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/harvest.ts#` (`combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome`, `harvestGrade`, `harvestedYield`, `harvestToInventory`).
- `src/farmbench/engine/machinery.ts#` (`combineRotorLossPct`, `crackedGrainDockPct`, `MACHINE_SERVICE_INTERVAL_HOURS`, `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineGrounded`, `coldStartFailureRisk`, `fullConditionValueCents`, `machineFuelBurnL`, `axleLimitLb`).
- `src/farmbench/engine/harvest-moisture.ts#` (`moistureCoupledHarvestLossPct`, `estimateFieldHarvestMoisturePct`), `src/farmbench/engine/work-windows.ts#` (`assessWorkWindow`, `workWindowAlerts`).
- `src/farmbench/tools/registry/machinery.ts#`, `src/farmbench/tools/registry/field-work.ts#` (harvest work orders) — do settings and header choices reach settlement, and are machinery arguments expressible?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/workforce.ts#workerSkillFactor` — do loss outcomes and operator-skill effects surface so the agent can learn what tuning paid?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit custom crews, grain carts, drying, marketing, or machine acquisition except where a harvest-loss decision directly changes them. The lens is whether machine tuning is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/combine-settings-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
