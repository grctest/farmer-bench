# Prompt: The owned-sensor-noise farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: buying a sensor tightens live noise and the advice that depends on it, and the capital is scored**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Sensors and subscriptions` — how owning a sensor improves reading fidelity and what it costs.
- `lat.md/land-water.md#Farm utilities` — how sensor-fed irrigation advice consumes readings.
- `lat.md/scoring.md#NAV and outcomes` — how sensor capital is bucketed and scored.
- `lat.md/weather.md#Forecasts` — how confidence-bearing forecasts are produced and consumed.

From these documents first, understand how the world, the four-phase clock, the sensor-fidelity contract and the public tool surface are supposed to work, and what an owned sensor is supposed to guarantee about advice fidelity.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Buy a sensor through `buy_sensor`, read its tightened measurements, drive a real irrigation decision from the advice, and compare a fixed-seed `--seed 1` run with and without the purchase using the fixed-seed dispatcher as the evidence harness; inspect the NAV sensor bucket at settlement. The audit is not about whether the farm is broadly profitable; it is about whether sensor ownership changes advice fidelity and is scored correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface purchasable sensors, their noise effect and the `buy_sensor` enabling tool?
2. **Purchase** — is `buy_sensor` from `infoEconomyToolEntries` exposed, routed and a real cash debit under a fixed `--seed 1`?
3. **Ownership state** — does the purchase mark the sensor as owned and persist that state for later ticks?
4. **Noise tightening** — does `sensorNoiseMultiplier` actually drop once the sensor is owned?
5. **Advice fidelity** — does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens?
6. **Forecast confidence** — does `forecastWeatherWithConfidence` narrow its confidence bands from the owned sensor?
7. **NAV scoring** — does `sensorCapitalCents` bucket the capital at settlement rather than losing it?
8. **Evidence and settlement** — does the fixed-seed A/B show an advice/decision change plus correct scoring, or is the purchase cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** NAV already has a sensor bucket, so the real seam is fidelity — a bought sensor may be scored as capital while its tightened `sensorNoiseMultiplier` never reaches `sensorIrrigationAdvice` or `forecastWeatherWithConfidence`, leaving advice unchanged. Specifically verify:

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` — find its live caller chain; does owning a sensor actually tighten the multiplier on live reads?
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor`) — is the purchase exposed, routed, debited, and does it mark the sensor owned in state?
- `src/farmbench/engine/scoring.ts#sensorCapitalCents` — confirm the capital is bucketed into NAV at settlement, not treated as a pure loss.
- `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` — does advice consume the tightened multiplier so irrigation guidance changes?
- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` — do confidence bands narrow from the owned sensor and reach a decision?
- For every helper the docs name, find its live callers: a published function with no `live caller` is a defect to record.
- Observation check: does the agent's status view surface the owned-sensor list, active noise multipliers, the `buy_sensor` tool and the sensor NAV line before and after purchase?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit subscriptions or professional consultations except where owned-sensor fidelity directly changes them. The lens is whether a bought sensor changes advice fidelity and is correctly scored.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
