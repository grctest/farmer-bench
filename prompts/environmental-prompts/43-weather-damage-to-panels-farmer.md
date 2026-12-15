# Prompt: The weather-damage-to-panels farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: extreme weather damaging structures** whose edge is surviving hail, derecho, and blizzard without losing panel and building value. The purpose is to find out whether this narrower structural-resilience tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Field weather, calibrated extremes, and storm events.
- `lat.md/enterprise-economics.md` — Energy structures, field-to-energy capacity, and asset value.
- `lat.md/events-markets.md` — Events, structural damage, and insurance or repair paths.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — structure and event tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, weather events and structure condition, work orders, and the public tool surface are supposed to work, and what a weather-resilient structure operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this storm-hardened farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tracks calibrated extremes, assesses hail swaths and structure damage, registers damaging events, and protects or repairs panels and buildings. It does not chase crop agronomy or livestock — structural survival is the whole edge, and this audit specifically tests whether calibrated extremes ever reach structure condition and NAV haircuts.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_enterprise_status`; does the agent see panel and structure condition?
2. **Extreme signal** — `CALIBRATED_EXTREMES`, `extremeEnabled`; can hail, derecho, and blizzard actually occur with real intensity?
3. **Hail swath** — `hailSwathIntensity`, `hailDamageForField`; does localized hail damage a field's panels and structures?
4. **Event registration** — `createEventSystem` fire/breakdown structure paths; do extremes register as damaging events?
5. **Structure entry** — `convertFieldToEnergy` structure entry; does damaged structure reduce energy capacity?
6. **NAV haircut** — does structure damage actually lower asset value and NAV, or is it cosmetic?
7. **Profit** — does a fixed-seed 365-day year make extremes consequential and repair worthwhile, or are panels invulnerable?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/calibrated-weather.ts#` (`CALIBRATED_EXTREMES`, `extremeEnabled`) — are extremes calibrated and enabled?
- `src/farmbench/engine/weather.ts#` (`hailSwathIntensity`, `hailDamageForField`) — does hail produce field-level damage?
- `src/farmbench/engine/events.ts#createEventSystem` — do fire and breakdown paths touch structures?
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` — does the structure entry reflect damage?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do extreme and structure-damage signals surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop yields, livestock, or energy pricing except where a structure decision directly changes them. The lens is whether weather damage reaches structures and NAV and is consequential, or is purely advisory.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`.
- Relevant changed files: `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/events.ts`.
- Resolved since the matching audit: storm/flood structure writes and NAV write-downs remain canonical and extremes are default-enabled.
- Remaining high-priority caveat: [High] the hail swath reaches crops but not panels, and fire still double-damages structures through the generic storm loop plus the targeted burn.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/weather-damage-to-panels-farmer/findings-and-fixes.md`.
