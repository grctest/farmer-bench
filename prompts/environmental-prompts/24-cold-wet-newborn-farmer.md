# Prompt: The cold-wet-newborn farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: cold, wet weather and neonatal losses** — the way rain, cold and dry bedding decide newborn survival, and how brooders and creep zones protect young stock. The purpose is to find out whether this narrower young-stock protection tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Herds (young stock, feed/water reserves, mortality checks).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards, Reserves and mortality.
- `lat.md/environmental-systems.md` — shelter, bedding and the newborn environment.
- `lat.md/weather.md` — rain, cold snaps and wet days.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — brooder, creep-zone and husbandry tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a protected young-stock herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this young-stock herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads cold-and-wet days, keeps bedding dry, deploys brooders and creep zones around newborn cohorts, and tracks neonatal mortality against protection provided. It does not run breeding or genetics programmes, health campaigns, or marketing — neonatal protection is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — rain and cold forecast, young-stock counts, bedding status and brooder/creep inventory; does the agent see exposure versus protection?
2. **Cold-wet assessment** — `assessColdWetNewborn`, risk flags and whether wet-cold conditions are actually detected.
3. **Bedding and dry zones** — `herdDiscipline`, bedding upkeep and whether it mutates risk state.
4. **Brooders** — `assessBrooder`, protection coverage and whether placement actually reduces losses.
5. **Creep zones** — `assessCreepZone`, young-stock feed access and shelter.
6. **Mortality settlement** — neonatal losses versus protection actually in place.
7. **Profit** — does a fixed-seed 365-day year reward protecting young stock and punish neglect through losses, or is neonatal protection cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a protected young-stock herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts#` (`assessColdWetNewborn`, `assessBrooder`, `assessCreepZone`).
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` — does discipline enforce the bedding and young-stock protections the assessments imply?
- `src/farmbench/engine/livestock-tick.ts` — are these assessments wired into the nightly tick so cold/wet conditions actually drive neonatal losses?
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` — do protected and unprotected cohorts diverge in condition?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do cold-wet risk flags and brooder/creep tools surface with enabling tools before losses land?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit adult heat load, winter rationing beyond newborns, breeding/genetics, or marketing except where neonatal survival directly changes them. The lens is whether cold-wet newborn protection is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-cohorts.ts`.
- Resolved since the matching audit: the verified-correct set holds: prompt-cited assessment symbols exist and the tick wires them into head loss and health.
- Remaining high-priority caveat: [High] the bedding-dry window contradiction and inert creep zones for tracked cohorts remain.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/cold-wet-newborn-farmer/findings-and-fixes.md`.
