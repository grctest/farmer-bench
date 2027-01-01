# Prompt: The blizzard and road-closure week farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a blizzard closes the roads for a week, blocking milk pickup, feed and fuel deliveries, and leaving livestock, water, power and repairs to be handled in isolation**. The purpose is to find out whether the winter logistics siege works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md#Daily weather` and `#Work windows` — snow, temperature, work-window and road/trafficability effects.
- `lat.md/land-water.md#Farm utilities` — water, power and access.
- `lat.md/livestock.md#Herds` and `#Dairy and processing` — feed, water, milk pickup and cold chain.
- `lat.md/machinery-labor.md#Fuel and logistics` — fuel, deliveries and hauling.
- `lat.md/environmental-systems.md#Manure storage and valorization` — winter storage and frozen-water risk where it applies.
- `lat.md/error-model.md#Tool result codes` — the refusal codes a blocked route should return.

From these documents first, understand what a storm physically blocks, what must be stockpiled before it, and which tools let a farmer cope during it.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer watching a blizzard forecast. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Before the storm, stock feed, water and fuel; during the storm, attempt a milk pickup, a feed delivery, a machine repair and a haul; discover what is blocked and what can be done; after the storm, recover and reconcile the losses. Record each day's state.

## 3. Trace the multi-day loop

Walk each day of the siege and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real block/loss/recovery effect, not a notice-only result):

1. **Pre-storm orientation** — do observations and forecasts expose the coming closure, current feed/fuel/water stocks and the tools to stockpile?
2. **Road closure** — does the road-closure decision actually block deliveries/hauling/milk pickup on the documented days, with a specific refusal code rather than a silent success?
3. **Feed and water** — does a snowed-in herd consume stored feed and water, and does an empty stock show a real consequence?
4. **Milk pickup** — if the bulk tank cannot be emptied, does it fill/cool/age and force a dump or penalty?
5. **Power/well** — where power, pumps or generators matter, does the storm cause a real outage with documented recovery?
6. **Machinery** — can a repair or part be obtained while the road is closed, or does the farmer have to wait?
7. **Animal safety** — do cold stress, frozen waterers and housing conditions change productivity/survival as documented?
8. **Manual workaround** — can the farmer use the remaining workers/owner hours and stockpiled supplies to mitigate losses while cut off?
9. **Recovery** — after the roads reopen, do deliveries resume and the missed obligations/costs settle honestly?
10. **Evidence** — does a fixed-seed storm week show the blocked/recovered sequence and the numeric cost, or is the closure cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether road closure and storm logistics are wired. Specifically verify:

- `src/farmbench/engine/safety-system.ts#roadClosureDecision`, `#roadWidthAllowed`
- `src/farmbench/engine/weather.ts#dailyWeather` — snow/ice/temperature weather that should drive the closure
- `src/farmbench/engine/observe.ts#buildObservation` — storm forecast visibility
- `src/farmbench/engine/livestock-ration.ts` / `livestock-tick.ts` — cold feed and frozen-water effects
- `src/farmbench/engine/dairy-operations.ts` — tank level/cooling during a blocked pickup
- `src/farmbench/tools/registry/logistics.ts` — delivery and haul booking gates
- Confirm the closure path reads persisted weather/state, not a caller flag, and that a blocked delivery cannot silently complete.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the winter siege and its blocked-logistics consequences. Do not audit unrelated weather mechanics beyond what the closure touches. Do not weaken a road or delivery gate; report the gap instead. Expected refusals (road closed, no feed) are successful outcomes; a silent delivery is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/blizzard-road-closure-week/` under `prompt_results/`. Within it create markdown documents mapping each day/stage of the siege, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-day notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed storm-week exercise showing the observed result.
