# Prompt: The resilient-power and automation farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an uptime engineer** whose edge is continuity — grid power backed by a fuelled generator, irrigation timers and standing Night automations, and preserved automation across carry-over so nothing critical ever stops. The purpose is to find out whether this narrower resilience tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Farm utilities and power (grid, generator, fuel, outages), Farm security (automation-adjacent controls).
- `lat.md/machinery-labor.md` — Fuel and logistics, Inputs and upkeep.
- `lat.md/finance.md` — Obligations and NAV buckets for automation/sensor capital.
- `lat.md/scoring.md` — NAV buckets, structures, and automation capital scoring.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — power, automation, and advanced-systems tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night automation, work orders, and the public tool surface are supposed to work, and what a resilient automated operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-dark farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent keeps generator fuel on hand, sets irrigation timers and standing Night rules, survives grid outages without stopping critical systems, and preserves automation across scheduler carry-over. It does not expand land, breed livestock, or trade — uptime is the whole edge, and unlike the diversified farmer it buys resilience for its own operation rather than selling energy.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_power_status`, `get_machinery_status`; does the agent see grid state, generator fuel, and automation rules?
2. **Power** — reporting grid outages, bounded outage modelling, nightly fuel burn, stop conditions on automation.
3. **Automation rules** — irrigation timers proposing work orders on moisture thresholds, standing Night rules and their review.
4. **Carry-over** — automation preservation across scheduler carry-over and resume decisions.
5. **Capital and NAV** — automation and sensor capital entering NAV buckets rather than scoring as pure loss.
6. **Failure drills** — failed wells/pumps refusing irrigation, failed barns cutting housing, failed bins raising shrink.
7. **Profit** — does a fixed-seed 365-day year reward uptime and punish outages through protected yield, or is resilience cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a resilient year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/power-system.ts#` (`powerAvailable`, `reportGridOutage`, `advancePowerNight`), `src/farmbench/engine/automation.ts#runNightAutomations` (irrigation-timer work-order proposals), `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
- `src/farmbench/engine/infrastructure-assets.ts#` (`failedInfrastructureKinds`, `failedStorageSpoilageFactor`, `FAILED_BARN_CAPACITY_LOSS_HEAD`) and `src/farmbench/engine/power-system.ts` — gating of irrigation, pasture, housing, and shrink; `failedStorageSpoilageFactor` lives in `infrastructure-assets.ts`, not `land-water.ts`, and is also read on the sale side in `src/farmbench/engine/market-system.ts`.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — NAV buckets for automation/sensor capital versus pure-loss treatment.
- `src/farmbench/engine/machinery.ts#` (`machineFuelBurnL`, `refuelTank`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `fuelDeliveryCostCents`), `src/farmbench/engine/infrastructure-assets.ts#` (`INFRASTRUCTURE_ASSET_KINDS`, `infrastructureBlocksField`, `advanceInfrastructureNight`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do outage state, fuel levels, timer proposals, and failed-asset gates surface with enabling tools before a critical system stops?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy depth, livestock production, or energy sales except where an uptime decision directly changes them. The lens is whether power and automation continuity are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/resilient-power-automation-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
