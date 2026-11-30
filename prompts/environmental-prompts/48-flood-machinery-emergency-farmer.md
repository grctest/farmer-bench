# Prompt: The flood-machinery emergency farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: floodwater threatening equipment and cold stores** whose edge is opening and mitigating incidents before rising water damages assets. The purpose is to find out whether this narrower flood-emergency tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Climate regimes, extreme precipitation, and flooding.
- `lat.md/environmental-systems.md` — Cold stores, waste, and environmental assets at risk.
- `lat.md/compliance-trade.md` — Incident reporting and compliance consequences.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — emergency and incident tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, extreme weather and incidents, work orders, and the public tool surface are supposed to work, and what a flood-ready emergency operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this disaster-prepared farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for flood-producing extremes, opens incidents, moves equipment and protects cold stores through response actions, and tracks nightly incident progression. It does not chase crop agronomy, livestock production, or marketing — emergency response is the whole edge, and this audit specifically tests whether weather auto-triggers real damage or only prints notices.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see flood risk, incident status, and at-risk equipment or cold stores?
2. **Flood trigger** — `CALIBRATED_EXTREMES`, `EVENT_MAGNITUDES`; does floodwater actually rise with weather?
3. **Incident open** — `openIncident`, `INCIDENT_PLAYBOOKS`; does a flood open a real incident automatically?
4. **Mitigation** — `respondToIncident`; can the agent move machines and sandbag stores, and does it mutate state?
5. **Nightly progression** — `advanceIncidentsNight`; do unmitigated incidents worsen and damage assets?
6. **Damage settlement** — is flood damage applied to equipment and cold stores and reflected in NAV?
7. **Profit** — does a fixed-seed 365-day year reward mitigation and punish neglect, or are floods notice-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/emergency-response.ts#` (`INCIDENT_PLAYBOOKS`, `openIncident`) — does a flood auto-open an incident?
- `src/farmbench/engine/emergency-response.ts#` (`respondToIncident`, `advanceIncidentsNight`) — do responses mutate state and incidents progress?
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` — is flood magnitude calibrated to weather?
- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` — can flood-producing rain actually occur?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do flood and incident states surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop yields, herd health, or marketing except where a flood or incident decision directly changes them. The lens is whether flood emergencies are live and consequential for assets and NAV, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/flood-machinery-emergency-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/events.ts#compoundLossFactor`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`.
- Relevant changed files: `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry/disaster-aid.ts`.
- Resolved since the matching audit: F-02 dead cold-store seam is resolved by distinct damage/protection factors stamped on the sandbag action.
- Remaining high-priority caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/flood-machinery-emergency-farmer/findings-and-fixes.md`.
