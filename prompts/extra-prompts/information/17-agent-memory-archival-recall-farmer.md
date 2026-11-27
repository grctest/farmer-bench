# Prompt: The agent-memory-archival-recall farmer

You are auditing FarmBench under **one narrow information lens: an agent must be able to recover overwritten memory entries from the bounded archive, and overflow and scratchpad clearing must be honest and observable**. The purpose is to find out whether memory loss is silent.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/agent-memory.md#Archival` — how overwritten values are retained and paged.
- `lat.md/agent-memory.md#Updates and patches` — structured versus legacy patch forms.
- `lat.md/agent-memory.md#Scratchpad lifecycle` — when scratchpad clears and is promoted.
- `lat.md/engine-support.md#Memory and physics` — memory state and its persistence.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what contract this audit is meant to hold.

## 2. Adopt the persona

Adopt the perspective of an agent that overwrites its own notes repeatedly at a fixed seed (for example `--seed 1`): drive the archive past its entry limit, page the archive back by section and entry id, and persist and restore the session. Do not invoke a live model provider without explicit operator authorization.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Archival recall** — can each overwritten value be paged back with its reason and stamp via `paginateMemoryArchive`?.
2. **Patch discipline** — are structured and legacy patch forms disjoint, and does an identical rewrite create no archive churn?.
3. **Observable overflow** — does forcing the archive past its limit drop the oldest values while `archiveOverflowCount` surfaces the loss?.
4. **Scratchpad lifecycle** — does scratchpad clear only at the correct day boundary and get snapshotted when stamped, and does `update_memory` alone not count as reflection?.
5. **Persistence** — do sections, entries and the archive survive a session persist/restore?.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/memory.ts#MEMORY_ARCHIVE_ENTRY_LIMIT`, `src/farmbench/engine/memory.ts#paginateMemoryArchive` — the bounded archive and its read path.
- `src/farmbench/engine/memory.ts#applyMemoryPatch`, `src/farmbench/engine/memory.ts#parseMemoryPatch`, `src/farmbench/engine/memory.ts#clearScratchpad` — the patch and clearing authorities.
- `src/farmbench/persistence/snapshot-storage.ts#persistTasksAndMemory` — that the archive is persisted.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate or edit golden files to make a call succeed; the purpose is to confirm the contract holds. Report any silent success as a finding.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
