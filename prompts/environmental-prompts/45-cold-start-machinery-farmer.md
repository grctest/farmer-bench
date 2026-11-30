# Prompt: The cold-start machinery farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: cold-weather machinery failure** whose edge is keeping summer-fuelled diesel equipment usable through freezing months. The purpose is to find out whether this narrower cold-start tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Machinery condition, fuel, breakdowns, and wear.
- `lat.md/season-workflows.md` — Seasonal work windows and freezing-season operations.
- `lat.md/cli-and-operations.md` — Operations tooling and machinery status reporting.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery tool groups and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, freezing-season work windows, work orders, and the public tool surface are supposed to work, and what a cold-hardy machinery operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cold-ready farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent detects freezing-season conditions, manages cold-start failure risk and breakdown hazard, and accounts for doubled wear on machines worked in the cold. It does not chase crop marketing, livestock, or energy — cold-start reliability is the whole edge, and this audit specifically tests whether freezing weather truly disables equipment or is only a notice.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_machinery_status`; does the agent see machine condition, fuel, and freezing-season state?
2. **Freezing detection** — `isFreezingSeason`; is the cold season actually detected and signalled in time?
3. **Cold-start risk** — `coldStartFailureRisk`, `COLD_START_UPSET_PCT`; does summer diesel in freezing weather create real failure risk?
4. **Breakdown hazard** — `breakdownHazard`, `createMachinerySystem`; does the risk convert into actual breakdowns?
5. **Wear** — `applyMachineWear`; is cold-season wear genuinely doubled rather than flat?
6. **Mitigation** — can the agent warm, refuel, or avoid cold starts, and does it change outcomes?
7. **Profit** — does a fixed-seed 365-day year reward cold readiness and punish ignored freeze risk, or are failures cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/machinery.ts#` (`isFreezingSeason`, `coldStartFailureRisk`) — is cold detected and risky?
- `src/farmbench/engine/machinery.ts#` (`breakdownHazard`, `applyMachineWear`) — do failures and doubled wear actually apply?
- `src/farmbench/engine/machinery-system.ts#COLD_START_UPSET_PCT` — is the upset magnitude calibrated?
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` — is the cold-start path wired into the season?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do freeze and breakdown risks surface with enabling tools?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy detail, livestock, or marketing except where a cold-start decision directly changes them. The lens is whether freezing-season machinery failure is live and consequential, or purely advisory.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
- Relevant changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/tools/registry/machinery.ts`.
- Resolved since the matching audit: F-02 is resolved by the exported 0.25 constant; F-04 is resolved by a named 4x wear multiplier matching the applied switch.
- Remaining high-priority caveat: [High] the profit lens is a 1-day condition proxy and cold risk still excludes machines without a fuel tank.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/cold-start-machinery-farmer/findings-and-fixes.md`.
