# Prompt: The snapshot watermark farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: append cursors advance exactly once per commit and replay cannot skip or duplicate rows**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/persistence-formats.md#Snapshot storage module` — how append cursors and watermark rows track commit progress.
- `lat.md/provenance-integrity.md#Snapshot integrity` — the guarantee that replay reads exactly the committed rows.
- `lat.md/runner-internals.md` — how session commits and replay cursors consume the append stream.
- `lat.md/persistence.md` — the commit and rollback model around append cursors.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what exactly-once cursor advancement is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent commits each session phase, reads back the append stream through replay, and forces rollback and rescan scenarios to probe whether rows are skipped or duplicated. It does not edit watermark files by hand. The audit is not about whether the farm is broadly profitable; it is about whether watermarks advance exactly once and replay is lossless and duplicate-free.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface current watermark/cursor values before a commit?
2. **Watermark read** — trace `readWatermarks`; does it return the authoritative committed cursor?
3. **Commit phase** — trace `commitSessionPhase`; does it advance the cursor exactly once per successful commit?
4. **Watermark write** — trace `writeWatermarks`; is it atomic with the row append so no gap or double advance occurs?
5. **Row parsing** — trace `parseSnapshotRow`; does replay read exactly the rows in the committed range?
6. **Rollback probe** — force a rollback and rescan; are already-committed rows skipped correctly without loss?
7. **Replay probe** — does a full replay produce each row exactly once, with no skips or duplicates?
8. **Evidence and settlement** — does a fixed-seed 365-day year show cursors advancing once, or can rollback or replay rescan drop records?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** rollback or replay rescan may drop records, so the cursor advance may not be atomic or may be advisory-only on some commit paths. Specifically verify:

- `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` — find its live callers; is it the authoritative cursor source?
- `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` — is the write synchronized with the append so the cursor cannot drift?
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` — does replay bound reads by the cursor and avoid duplicates?
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` — does it advance the cursor exactly once per commit, including on retry?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the watermark/replay lens directly changes them. The lens is whether append cursors are live, observable and exactly-once.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/snapshot-watermark-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
