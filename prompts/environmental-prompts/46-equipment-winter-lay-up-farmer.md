# Prompt: The equipment winter-lay-up farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: winter lay-up of idle equipment** whose edge is fogging, fuelling, and storing machines before the frozen months so they survive until spring. The purpose is to find out whether this narrower lay-up tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Idle machinery, storage, upkeep costs, and notices.
- `lat.md/season-workflows.md` — End-of-season close-out and freezing-season timelines.
- `lat.md/cli-and-operations.md` — Operations tooling and machinery status reporting.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery tool groups and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, freezing-season timing, work orders, and the public tool surface are supposed to work, and what a disciplined winter-lay-up operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-stored farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for the freezing-season threshold, pays lay-up costs, issues the proper notices, and stores idle machines before the freeze. It does not chase crops, livestock, or marketing — equipment preservation is the whole edge, and this audit specifically tests whether freezing-season storage is realistically enforced or only a notice.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_machinery_status`; does the agent see which machines are idle and their lay-up state?
2. **Deadline** — `isFreezingSeason`; is the freeze threshold known early enough to act, and signalled?
3. **Lay-up action** — `applyMachineLayUp`, `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE`; can the agent fog and store machines at a real cost?
4. **Enforcement** — does lay-up actually protect machines through winter, or is it a notice-only no-op?
5. **Cold exposure** — machines left out through the freeze; do they realistically degrade and break down?
6. **Cost and NAV** — is lay-up cost settled and balanced against damage avoided?
7. **Profit** — does a fixed-seed 365-day year reward proper lay-up and punish neglect, or is storage cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/machinery-system.ts#` (`applyMachineLayUp`, `MACHINE_LAY_UP_COST_CENTS`) — does lay-up mutate state and cost money?
- `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE` — is a notice emitted, and is that all it does?
- `src/farmbench/engine/machinery.ts#isFreezingSeason` — is the storage deadline tied to a real freeze signal?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does lay-up status surface, and do the enabling tools and schemas exist so storage is reachable before the freeze?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy, livestock, or marketing except where a lay-up decision directly changes them. The lens is whether winter lay-up is live and consequential for equipment survival, or merely a notice.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
- Relevant changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/automation-assets.ts`.
- Resolved since the matching audit: lay-up tool registration, the 8,500-cent balanced posting and cover protection remain live; none of the five findings was resolved.
- Remaining high-priority caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer/findings-and-fixes.md`.
