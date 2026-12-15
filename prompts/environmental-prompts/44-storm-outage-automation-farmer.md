# Prompt: The storm-outage automation farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: storm-driven grid outages** whose edge is keeping critical systems running while standing automation rules stop safely during a storm. The purpose is to find out whether this narrower storm-continuity tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Farm utilities, grid power, generator fuel, and outages.
- `lat.md/weather.md` — Climate regimes, storms, and compound-disaster campaigns.
- `lat.md/cli-and-operations.md` — Operations tooling and Night automation controls.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — power and automation tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, storm outages and Night automation, work orders, and the public tool surface are supposed to work, and what a storm-proof automated operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-dark farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reports grid outages, burns generator fuel, ensures standing rules skip safely when power is down, and follows compound-disaster playbooks. It does not expand land, breed livestock, or trade — storm continuity is the whole edge, and this audit specifically tests whether storms truly cut power and stop automation or are merely notices.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_power_status`, `get_machinery_status`; does the agent see grid state, fuel, and automation rules?
2. **Outage report** — `report_grid_outage`, `MAX_OUTAGE_DAYS`; can the agent report an outage and is it bounded and modelled?
3. **Fuel burn** — `advancePowerNight`, `powerAvailable`; does the generator burn fuel nightly and actually keep power on?
4. **Automation skip** — `runNightAutomations`; do standing rules genuinely skip when the grid is down?
5. **Compound disaster** — `COMPOUND_DISASTER_CAMPAIGNS`, `INCIDENT_PLAYBOOKS`; do storm campaigns add real outage steps?
6. **Recovery** — does power restore and automation resume after the outage ends, with fuel accounted?
7. **Profit** — does a fixed-seed 365-day year reward continuity and punish unhandled outages, or are storms cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/power-system.ts#` (`powerAvailable`, `reportGridOutage`, `advancePowerNight`, `MAX_OUTAGE_DAYS`) — is the outage really modelled?
- `src/farmbench/engine/automation.ts#runNightAutomations` — do rules actually skip during an outage?
- `src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS` — do storms create outage steps?
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` — is there a storm-outage playbook?
- `src/farmbench/tools/registry/operations.ts` — are `report_grid_outage` and `get_power_status` exposed?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do outage, fuel, and skip states surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy depth, livestock, or energy sales except where a storm or power decision directly changes them. The lens is whether storm outages and automation stops are live and consequential, or purely advisory.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`.
- Relevant changed files: `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/events.ts`.
- Resolved since the matching audit: F-01 is resolved: the campaign power-outage step now cuts the grid; bounded outages and ledger fuel burn remain live.
- Remaining high-priority caveat: [High] the profit lens is a 1-day power proxy and `report_grid_outage extend` remains caller-controlled and unbounded across the year.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/storm-outage-automation-farmer/findings-and-fixes.md`.
