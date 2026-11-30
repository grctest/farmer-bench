# Prompt: The solar-radiation generation farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: sunlight-driven energy** whose edge is turning daily solar radiation and its forecast into settled electricity revenue. The purpose is to find out whether this narrower solar tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Daily weather, solar radiation, and forecasts.
- `lat.md/enterprise-economics.md` — Energy enterprises, field-to-energy conversion, contracts, and payback.
- `lat.md/events-markets.md` — Energy markets and weather-linked events.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — energy tool groups and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, daily weather and forecasts, work orders, and the public tool surface are supposed to work, and what a solar-energy operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this solar-powered farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads daily solar radiation and forecast confidence, converts fields into energy capacity, settles energy contracts, and tracks capital payback. It does not chase crop yields, livestock, or grain marketing — energy is the whole edge, and this audit specifically tests whether sunlight ever changes settled revenue or whether field-to-energy stays a flat contract.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_enterprise_status`; does the agent see panel capacity, contract terms, and daily solarMj?
2. **Radiation signal** — `dailyWeather`, `DailyWeather`, `forecastWeatherWithConfidence`; does sunlight vary by day and is the forecast usable?
3. **Calibration** — `AMES_ANCHOR`; is solar output anchored to a real climate rather than arbitrary constants?
4. **Conversion** — `convertFieldToEnergy`; does sunlight actually change energy output, or is it flat?
5. **Settlement** — `settleEnergyContracts`, `ENERGY_ECONOMICS`; do varying electrons settle real revenue?
6. **Payback** — `energyPaybackYears`; does energy capital genuinely pay back over a season?
7. **Profit** — does a fixed-seed 365-day year reward high-radiation years and punish low ones, or is solar revenue cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#` (`dailyWeather`, `DailyWeather`, `forecastWeatherWithConfidence`) — is solarMj actually produced and forecast?
- `src/farmbench/engine/diversified-enterprises.ts#` (`ENERGY_ECONOMICS`, `convertFieldToEnergy`) — is conversion a real state change?
- `src/farmbench/engine/diversified-enterprises.ts#` (`settleEnergyContracts`, `energyPaybackYears`) — does settlement use radiation?
- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` — is solar tied to a real anchor?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do solar and energy tools surface before revenue is booked?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy depth, livestock production, or grain marketing except where an energy decision directly changes them. The lens is whether solar radiation is live and consequential for settled energy revenue, or merely an advisory reading behind a flat contract.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/phenology.ts#solarGddModifier`.
- Relevant changed files: `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/engine/calibrated-weather.ts`.
- Resolved since the matching audit: published weather seed, Ames-anchored fallback, `acres` schema and real conversion/settlement are resolved.
- Remaining high-priority caveat: [High] the profit lens is a 1-day availability proxy, payback ignores metered output and mid-season calls settle a full year.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer/findings-and-fixes.md`.
