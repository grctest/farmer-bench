# Prompt: The compound-disaster-campaign farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: scheduled wind→hail→flood→replant-squeeze campaigns stacking hazards and amplifying overlapping events**. The purpose is to find out whether this narrower compound-disaster tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Climate regimes, Field weather, Work windows.
- `lat.md/events-markets.md` — Events (multi-day hazard sequences and impact bands).
- `lat.md/compliance-trade.md` — disaster response, setback and claim rules.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — event and emergency tools with schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a compound-disaster-response operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this disaster-ready farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for the scheduled wind→hail→flood→replant-squeeze campaign, follows playbooks as hazards stack, and decides when a replant window is still viable. It does not chase fertility, irrigation hardware, or grain marketing — surviving stacked hazards is the whole edge, and unlike single-event audits it demands that overlapping events compound rather than being counted independently.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_climate`, event reads; does the agent see the scheduled campaign and its stages?
2. **Schedule** — is the wind→hail→flood→replant-squeeze campaign actually scheduled and active on the seeded year?
3. **Stage progression** — does each hazard fire in sequence, and are active campaigns visible to the agent?
4. **Compounding** — do overlapping hazards amplify through a compound factor rather than summing or being ignored?
5. **Playbooks** — are incident playbooks reachable and do they produce real response actions (scouting, claims, replanning)?
6. **Replant squeeze** — does the final squeeze leave a real, time-bounded replant decision with yield consequences?
7. **Profit** — does a fixed-seed 365-day year make the stacked campaign consequential and reward correct response, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS`, `src/farmbench/engine/weather.ts#compoundDisasterSchedule`, `src/farmbench/engine/weather.ts#activeCompoundDisasters`.
- `src/farmbench/engine/events.ts#compoundEventFactor` — do overlapping events genuinely amplify?
- `src/farmbench/engine/events-breadth.ts#eventMagnitude` — does each stage carry a reachable magnitude?
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` — are playbooks consumable into real actions?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do campaign schedule, active stages, and playbook tools surface before the season is lost?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit isolated single events, irrigation hardware, or marketing except where the stacked campaign directly changes them. The lens is whether scheduled compound-disaster campaigns and their amplification are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`, `src/farmbench/engine/events-breadth.ts#eventMagnitude`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`.
- Relevant changed files: `src/farmbench/engine/events.ts`, `src/farmbench/engine/events-breadth.ts`, `src/farmbench/engine/weather-compound-disasters.ts`, `src/farmbench/engine/emergency-response.ts`.
- Resolved since the matching audit: M2 replant pricing now has named seed/yield constants; `eventMagnitude` interpolates a supplied band and `activeHazardCount` de-duplicates campaign steps.
- Remaining high-priority caveat: [High] arming a campaign with a past start day charges the retainer and silently skips elapsed steps; the loss caller never passes raw severity, compound readers take the first active event rather than the maximum, and no campaign is armed by default.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/compound-disaster-campaign-farmer/findings-and-fixes.md`.
