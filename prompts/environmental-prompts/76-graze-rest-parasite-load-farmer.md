# Prompt: The graze-rest parasite-load farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: graze days build paddock parasite load and rest days decay it, but the tracked load must reach herd health to be a real force**. Grazing-lease and fly-season prompts cover allocation and insects, not pasture parasite accumulation.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md#Housing and grazing` — paddocks and rest.
- `lat.md/livestock-systems.md#Welfare and husbandry` — parasite and drench.
- `lat.md/weather.md#Daily weather` — season length for pasture growth.
- `lat.md/environmental-systems.md` — environmental accumulation.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this narrow lens is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Restrict the farm to a rotational grazing enterprise with a drench option.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the paddock readout expose parasite load, days grazed and days rested before allocation?.
2. **Accumulation** — does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from real graze days?.
3. **Decay** — does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days, and does a long rest reach a visible floor?.
4. **Health reach** — does the load change intake, condition or health through the herd tick, or is it stored but never consumed?.
5. **Profit** — does a fixed-seed season show a real cost of heavy grazing versus rest plus drench, with withdrawal respected at sale?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a parasite load that is persisted and validated but never read by the herd tick is the central finding to test. Specifically verify:

- `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY`, `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY`, `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/grazing.ts#restPaddockGrowth` — that load is accumulated and decayed.
- `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/scoring.ts#computeNav` — whether the load reaches health and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this lens directly depends on them. Do not change weather, physics, or scoring constants to make the audit easier; report unwinnable or unobservable seams as findings.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/observe-alerts.ts`.
- Resolved since the matching audit: nightly rest decay and the herd-tick consequence (intake, health, realized loss, mortality) are live, as are the gain/decay constants, paddock validation/readouts and the FEC→drench→withdrawal programme.
- Remaining high-priority caveat: [Medium] load gain still uses planned animal-days, the FEC draw ignores the paddock load, drench never lowers pasture load, and no paired grazing lens exists.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/findings-and-fixes.md`.
