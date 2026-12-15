# Prompt: The solar-wind-electricity farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: contracted-floor energy revenue linked to seasonal solar/wind resource, with capital and decommission liability**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — energy enterprises, field conversion, contracts and payback.
- `lat.md/land-water.md#Farm utilities` — on-farm energy assets and their capital/decommission treatment.
- `lat.md/weather.md` — daily weather and solar radiation that a weather-linked energy sale would use.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a solar/wind electricity sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this energy farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent converts a field to energy capacity, watches daily weather, settles energy contracts and tracks capital payback plus decommission liability. It does not chase crop yields, livestock or grain marketing; energy revenue is the whole edge, and this audit specifically tests whether weather ever changes settled revenue or whether the contract stays flat. The audit is not about whether the farm is broadly profitable; it is about whether energy value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface energy capacity, contract terms and daily solar/radiation before conversion?
2. **Weather signal** — `dailyWeather`: does radiation vary by day, and is it read by any settlement path?
3. **Conversion** — `convertFieldToEnergy`: is it a real state mutation that creates an income-bearing asset?
4. **Economics** — `ENERGY_ECONOMICS`: do capital and decommission terms define an actual cash obligation?
5. **Settlement** — `settleEnergyContracts`: is revenue posted to cash/receivables, and does it depend on generation?
6. **Tools** — call `diversificationToolEntries` entries through the dispatcher; confirm a caller-supplied price is rejected and the engine-derived quote is used.
7. **Liability** — does decommission actually debit cash at end of life, or stay an advisory note?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `ENERGY_ECONOMICS`, `convertFieldToEnergy` and `settleEnergyContracts` may post a flat annual figure regardless of `dailyWeather`, leaving solar/wind output advisory-only. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`, `#convertFieldToEnergy`, `#settleEnergyContracts` — find live callers and confirm real settlement.
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — are conversion and settlement tools exposed and reachable?
- `src/farmbench/engine/weather.ts#dailyWeather` — is any radiation value consumed by energy settlement, or only by observations?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit biogas digesters, net metering or crop agronomy except where an energy sale directly changes them. The lens is whether solar/wind energy revenue is live, observable and correctly settled, or merely a flat contract behind a weather reading.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
