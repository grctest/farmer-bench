# Prompt: The smoke-lightning-work-window farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: seeded smoke and lightning flags gating spray, harvest, and outdoor work through a consolidated work window**. The purpose is to find out whether this narrower work-window tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md` — Work windows (smoke, lightning, safe-field conditions).
- `lat.md/cli-and-operations.md` — daily operations, scheduling, night advance.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — work-window tools and schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a work-window-constrained operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this work-window-aware farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the consolidated work window each morning, respects smoke and lightning restrictions on spray, harvest, and crew tasks, and reschedules when the window closes. It does not chase fertility, marketing, or equipment purchases — the work window is the whole edge, and unlike single-task audits it tests one shared gate across all outdoor work.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, work-window reads; does the agent see today's smoke index, lightning probability, and allowable tasks?
2. **Window computation** — is the work window a real consolidated verdict per day from weather flags rather than a static label?
3. **Smoke gating** — does a seeded smoke restriction actually block spray and outdoor work when the index is high?
4. **Lightning gating** — does lightning probability actually close the window for harvest and crew safety?
5. **Night advance** — does the window and its alerts advance correctly each night so restrictions track the season?
6. **Scheduling response** — can the agent reschedule blocked work orders, and do they settle when the window reopens?
7. **Profit** — does a fixed-seed 365-day year make work windows consequential so ignoring them costs yield or safety, or are they cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/work-windows.ts#workWindowForDay`, `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`, `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `src/farmbench/engine/work-windows.ts#workWindowAlerts`.
- `src/farmbench/engine/work-windows.ts#SMOKE_RESTRICT_INDEX`, `src/farmbench/engine/work-windows.ts#LIGHTNING_BASE_PROBABILITY` — are the smoke and lightning drivers real and seeded?
- `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` — is the window actually exposed on the public tool surface?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do window verdicts and alerts surface with enabling tools before work is attempted?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit smoke generation sources, pesticide choice, or marketing except where a work-window decision directly changes them. The lens is whether the consolidated smoke-and-lightning work window is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`.
- Relevant changed files: `src/farmbench/engine/work-windows.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/labor-system.ts`.
- Resolved since the matching audit: the stale 'work windows close only outdoor' item is resolved for harvest; the smoke/lightning seam remains default-enabled and day+1 cached.
- Remaining high-priority caveat: [Medium] the smoke draw is uniform so closures are the norm, the public spray read ignores field trafficability, and the work-window reference lens is a synthetic yield patch.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer/findings-and-fixes.md`.
