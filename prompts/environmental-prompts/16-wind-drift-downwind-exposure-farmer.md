# Prompt: The wind-drift-downwind-exposure farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure, beyond binary label gates**. The purpose is to find out whether this narrower drift-exposure tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Field weather (wind speed and direction).
- `lat.md/compliance-trade.md` — label setbacks, off-target rules, complaints.
- `lat.md/community-welfare.md` — Community standing (neighbour exposure, complaints).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — spray and observation tools with schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a drift-aware spraying operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this drift-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads continuous wind speed and direction, computes setback and deposition from distance, and schedules spraying to avoid drifting onto downwind neighbours and risking complaints. It does not chase fertility, harvest logistics, or marketing — drift exposure is the whole edge, and unlike a binary label-gate audit it insists that risk scale continuously with wind and distance.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, forecasts; does the agent see continuous wind speed, direction, and neighbour locations?
2. **Setback** — does drift setback distance scale from wind speed and direction rather than a fixed label number?
3. **Deposition** — does a continuous deposition factor decide how much product reaches target versus moving off-target?
4. **Spray decision** — can the agent hold or proceed on a spray work order using the computed drift risk rather than only a binary gate?
5. **Neighbour exposure** — does downwind distance and direction drive a neighbour exposure and complaint risk signal?
6. **Consequence** — do complaints actually mutate community standing and feed back into future operations?
7. **Profit** — does a fixed-seed 365-day year reward wind-smart timing and punish drift damage to standing, or is drift cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `src/farmbench/engine/weather.ts#driftDepositionFactor`.
- `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`, `src/farmbench/engine/application-constraints.ts#driftOffTarget`, `src/farmbench/engine/application-constraints.ts#complaintLikely`.
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` — do complaints really change standing?
- `src/farmbench/engine/community.ts#driftComplaintRisk` — is risk continuous in wind and distance, not a binary gate?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do wind, setback, deposition, and complaint risk surface with enabling tools before spraying?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility, sprayer hygiene, pesticide efficacy, or marketing except where a drift decision directly changes them. The lens is whether continuous wind-and-distance drift exposure is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/wind-drift-downwind-exposure-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`, `src/farmbench/engine/application-constraints.ts#MPH_PER_MS`, `src/farmbench/engine/application-constraints.ts#windMphFromMs`, `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE`.
- Relevant changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/observe-views.ts`.
- Resolved since the matching audit: W-01 is resolved: `sprayDriftDecision` is wired into field work and observation; W-05 seeded-wind defaults and W-06 unit conversion via `MPH_PER_MS` are live.
- Remaining high-priority caveat: [High] label and settlement authorities still disagree and the profit lens is a soil proxy.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/wind-drift-downwind-exposure-farmer/findings-and-fixes.md`.
