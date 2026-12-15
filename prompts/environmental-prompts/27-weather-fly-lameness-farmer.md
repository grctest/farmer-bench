# Prompt: The weather-fly-lameness farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: weather-driven fly and lameness pressure** — the way hot months drive fly-strike and wet months drive footbath and lameness pressure, while shearing gives heat and fly relief. The purpose is to find out whether this narrower husbandry tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — herd husbandry, shearing, fly-strike and lameness pressure.
- `lat.md/environmental-systems.md` — Worker safety (handling and footbath facilities).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards, condition drift.
- `lat.md/weather.md` — hot months and wet months.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — husbandry, footbath and shearing tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-managed herd health programme is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this healthy herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks hot months for fly-strike and wet months for footbath and lameness pressure, times shearing for heat and fly relief, and keeps barn hygiene high to limit penalties. It does not run breeding or genetics programmes, ration formulation, or marketing — weather-driven husbandry is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — hot/wet forecast, herd health status, fly and lameness pressure, footbath and shear status; does the agent see seasonal pressure coming?
2. **Fly pressure** — `programmePenalties`, hot months and fly-strike penalties.
3. **Lameness pressure** — wet months, footbath upkeep and `checkBarnHygiene`.
4. **Shearing** — `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE` and whether shearing actually delivers heat and fly relief.
5. **Hygiene** — barn hygiene, penalty settlement and whether hygiene actions mutate state.
6. **Condition** — body-condition drift driven by unmanaged fly and lameness pressure.
7. **Profit** — does a fixed-seed 365-day year reward shearing and hygiene and punish fly/lameness through health and condition loss, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a healthy herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-husbandry.ts#` (`programmePenalties`, `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`).
- `src/farmbench/engine/predation.ts#checkBarnHygiene` — does hygiene feed into the husbandry and lameness penalties?
- `src/farmbench/engine/weather.ts#dailyWeather` — do hot and wet month signals actually reach the husbandry penalty logic?
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` — do managed and unmanaged herds diverge in condition?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do fly/lameness pressure and footbath/shear tools surface with enabling tools before penalties land?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit heat-intake ration math, winter rationing, or marketing except where a husbandry decision directly changes them. The lens is whether weather-driven fly and lameness husbandry is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: SHEAR_HEAT_RELIEF_MONTHS is now read by the shear tool advisory (not by `shearReliefActive`), `bcsTrend` is observed in `get_welfare_report`/`get_herd_status`, and the husbandry counterfactual is present.
- Remaining high-priority caveat: [High] `dip_footbath` writes a footbath-only parasite programme that suppresses the fly-strike and lice/mange hazard (and its enabling notice) while `programmeActive` is false.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/weather-fly-lameness-farmer/findings-and-fixes.md`.
