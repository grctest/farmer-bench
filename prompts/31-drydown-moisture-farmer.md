# Prompt: The grain dry-down and moisture farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a moisture manager** whose edge is dry-down — cutting at the right moisture, drying to safe storage levels, tracking humidity-driven equilibrium, and avoiding shatter, dockage, and mycotoxin. The purpose is to find out whether this narrower moisture tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Hauling and storage (drying, aeration, mycotoxin, wet holding), Harvest losses and field history, Valuation and moisture.
- `lat.md/crops.md` — Yield and harvest (grade, moisture, drying into inventory).
- `lat.md/weather.md` — Daily weather, Field weather (humidity inputs to drydown).
- `lat.md/marketing-channels.md` — Elevator moisture disposition and dockage.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — harvest/drying/storage tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a moisture-managed harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this moisture-disciplined farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent times cutting by field moisture, dries batches within dryer throughput and fuel budgets, aerates to equilibrium, and sells before mycotoxin or shatter losses bite. It does not trade contracts, hedge, or process grain — moisture math is the whole edge, and unlike the elevator-matrix farmer it optimises the grain itself rather than the destination.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see field moisture estimates, humidity-driven drydown, and wet-holding clocks?
2. **Cut timing** — estimated field harvest moisture, moisture-coupled harvest loss, soybean shatter rules.
3. **Drying** — dryer throughput bounds, batch sizing and fuel, moisture discounts on wet grain.
4. **Aeration and equilibrium** — equilibrium moisture tracking, humidity-resolved aeration, safe-storage thresholds.
5. **Wet-grain risk** — mycotoxin risk on warm wet storage, silo heating risk, advancing wet-holding clocks.
6. **Sale** — moisture disposition at the elevator and its effect on settled value.
7. **Profit** — does a fixed-seed 365-day year reward dry grain and punish wet handling through dockage and spoilage, or is moisture cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/drying.ts#` (`estimateDrying`, `safeStorageMoisture`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `planDryerBatch`, `dryerBatchFuelGallons`, `aerationEquilibriumMoisturePct`, `mycotoxinRiskIndex`).
- `src/farmbench/engine/harvest-moisture.ts#` (`estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `estimateFieldHarvestMoistureWithHumidityPct`, `saturationVaporPressureKpa`, `resolveAerationHumidity`), `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN` (`calibratedDrydownRatePctPerDay`, `soybeanEmcMoisturePct`, `soybeanShatterBushelsPerAcre`).
- `src/farmbench/engine/harvest.ts#` (`harvestGrade`, `drydownMoisture`, `moistureDiscountCents`, `harvestToInventory`), `src/farmbench/engine/storage-logistics.ts#` (`siloHeatingRisk`, `advanceWetHoldingClocks`, `storageCapacityAvailable`), `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`.
- `src/farmbench/engine/weather.ts#` (`relativeHumidityForDay`, `fieldWeather`) and their feeds into drydown.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do moisture estimates, dryer batches, and wet-holding warnings surface with enabling tools before grain spoils or shatters?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit bin capital, elevator choice, contracts, or processing except where a moisture decision directly changes them. The lens is whether moisture management is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/drydown-moisture-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
