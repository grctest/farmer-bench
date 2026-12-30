# Prompt: The net-metering farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: bought electricity carries an engine tariff and grid export settles only metered surplus**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Farm utilities` — on-farm power availability, outages and grid ties.
- `lat.md/enterprise-economics.md` — energy enterprises and any sale/credit path for produced power.
- `lat.md/enterprise-economics.md#Final energy settlement guards` — the single kWh authority and power-export meter settlement.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a grid-export/net-metering sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this power-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent checks power availability, reports an outage, buys electricity as an input and tries to find any path that sells or credits surplus power back to the grid. It finds only a cost side and must prove whether a receivable ever exists. The audit is not about whether the farm is broadly profitable; it is about whether net-metering value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface power state, outage flags and any export/credit term before decisions?
2. **Power availability** — `powerAvailable`: does it gate real operations or only emit a status notice?
3. **Outage handling** — `reportGridOutage` and `advancePowerNight`: do they mutate state with economic consequences?
4. **Purchased input and tariff** — inspect `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` and `#catalogPowerPrices`; the `utility` product category (and its electricity row) was removed from the catalog, so confirm the buy tariff is engine-published and bought power has no sale/credit counterpart.
5. **Energy cost** — `irrigationEnergyCostCents`: does power consumption debit cash as a real cost?
6. **Export path** — search the dispatcher for any grid-export or power-sale tool; record its absence or notice-only behavior.
7. **Caller price** — if any power-sale tool exists, confirm a caller-supplied price is rejected and the engine-derived quote is used.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `powerAvailable`, `reportGridOutage` and `advancePowerNight` only gate or notify, and the `utility` catalog row for electricity no longer exists, so standalone generator surplus has no settlement tool. Specifically verify:

- `src/farmbench/engine/power-system.ts#powerAvailable`, `#reportGridOutage`, `#advancePowerNight` — find live callers and any cash consequence.
- `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH`, `#POWER_EXPORT_CENTS_PER_KWH`, `#catalogPowerPrices` — there is no `utility` product catalog file or electricity row; confirm bought power is buy-only and that `#powerExportQuoteCents`/`#settlePowerExport` are the only export path.
- `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` — confirm the power side is cost-only.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit solar/wind generation contracts, biogas or irrigation hydraulics except where a power-sale path directly changes them. The lens is whether net metering is live, observable and correctly settled, or absent behind a cost-only catalog row.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/54-net-metering-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
