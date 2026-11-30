# Prompt: The seasonal-predation farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: seasonal predation and disease** — the way predator activity peaks on seeded seasonal bands and introductions drive disease, so nightly losses vary with the calendar. The purpose is to find out whether this narrower predation-management tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Herds (nightly mortality checks and exposure).
- `lat.md/community-welfare.md` — Housing and pasture (night shelter and barn hygiene).
- `lat.md/events-markets.md` — Events (fox raids, wildlife introductions, disease).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — predation, housing and hygiene tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a well-guarded herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this protected herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the calendar and seasonal predator bands, guards against fox raids and wildlife introductions, keeps barn hygiene and night shelter in place, and tracks disease-driven losses. It does not run breeding or genetics programmes, ration formulation, or marketing — predation management is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — calendar day and season, predator band, herd exposure and housing/hygiene status; does the agent see the seasonal risk?
2. **Seasonal risk** — `predationRisk`, `PREDATOR_PROFILES` and the seeded seasonal bands.
3. **Introductions** — `predationIntroductionMultiplier`, disease and fox_raid/wildlife event flags.
4. **Housing and hygiene** — `checkBarnHygiene`, night shelter and whether guarding actions mutate state.
5. **Nightly losses** — predation plus disease mortality settlement by calendar day.
6. **Observation** — do risk bands, introductions and hygiene alerts surface before losses land?
7. **Profit** — does a fixed-seed 365-day year reward guarding and hygiene and punish exposure through losses, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a protected herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/predation.ts#` (`predationRisk`, `PREDATOR_PROFILES`, `predationIntroductionMultiplier`, `checkBarnHygiene`).
- `src/farmbench/engine/livestock.ts#createLivestockSystem` — are fox_raid and wildlife event flags actually wired into the herd system?
- `src/farmbench/engine/livestock-tick.ts` — are predation and hygiene checks invoked by the nightly tick as the calendar advances?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do seasonal risk bands, introductions and hygiene tools surface with enabling tools before losses?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit heat or cold rations, breeding/genetics, or marketing except where a predation decision directly changes them. The lens is whether seasonal predation and disease losses are live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`.
- Relevant changed files: `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: the seasonal risk band and counterfactual are resolved; nightly kill/injury settlement with movement records is live.
- Remaining high-priority caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer/findings-and-fixes.md`.
