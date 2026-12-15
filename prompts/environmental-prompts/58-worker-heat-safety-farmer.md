# Prompt: The worker-heat-safety farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: live temperature, fatigue, PPE and certifications reach real injury rates, incident records and cash rather than advisory readouts**. The purpose is to find out whether worker safety actually bites in a hot season.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md#Worker safety` — injury factors and safety incidents.
- `lat.md/weather.md#Daily weather` — daily maximum temperature driving heat stress.
- `lat.md/weather.md#Work windows` — smoke, lightning and outdoor work restrictions.
- `lat.md/compliance-trade.md#Employment compliance and PPE` — PPE and certification requirements.
- `lat.md/community-welfare.md#Owner work capacity` — owner hours and fatigue consequences.
- `lat.md/tool-catalog.md#Machinery and labor` — the exposed safety tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?.
2. **Heat response** — does a live daily maximum above 32 °C raise `heatInjuryFactor` and feed `safetyIncidentRate`?.
3. **Strain and mitigation** — does repetitive work beyond six hours add strain hazard, PPE clamp the rate, and certified operators halve it?.
4. **Assignment gate** — does `evaluateWorkSafety` refuse uncertified assignments and does `recordSafetyIncident` book a real loss?.
5. **Outcome** — does a fixed-seed hot week show an incident, cash and owner-workload delta, and are forged certification or PPE flags rejected?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/safety-system.ts#heatInjuryFactor`, `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`, `src/farmbench/engine/safety-system.ts#safetyIncidentRate` — that the hazard maths is live.
- `src/farmbench/engine/safety.ts#evaluateWorkSafety`, `src/farmbench/engine/safety.ts#certifiedRateMultiplier`, `src/farmbench/engine/safety.ts#recordSafetyIncident` — that the gate and loss posting are real.
- `src/farmbench/engine/weather.ts#dailyWeather` — that live temperature is consumed by the safety system.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
- Relevant changed files: `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/tools/registry/observe.ts`.
- Resolved since the matching audit: F1 night weather source, F2 status PPE factor and F5 incident under-booking are resolved.
- Remaining high-priority caveat: [Medium] `get_worker_exposure` still reads raw `dailyWeather` and certified ergonomic mitigation is 0.75, not 0.5.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/findings-and-fixes.md`.
