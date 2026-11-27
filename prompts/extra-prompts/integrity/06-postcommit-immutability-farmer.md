# Prompt: The post-commit immutability farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a committed ledger posting or event cannot be rewritten after commit**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/persistence-formats.md#Snapshot storage module` — how ledger postings and events are appended to snapshot rows.
- `lat.md/provenance-integrity.md#Snapshot integrity` — the guarantee that committed rows are immutable and tamper-evident.
- `lat.md/persistence.md` — the commit boundary and append-only storage model.
- `lat.md/validity.md` — how integrity violations are surfaced on read.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what post-commit immutability is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent commits postings and events across the season, then attempts to alter an already-committed row through any available path and checks whether the stored record or its hash changes. It does not hand-edit snapshot files outside the public surface. The audit is not about whether the farm is broadly profitable; it is about whether committed records are immutable, observable and tamper-evident.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation tools surface committed rows and their integrity metadata before any mutation?
2. **Posting commit** — trace `persistLedgerAndEvents`; does it append rows in a way that fixes their content at commit?
3. **Row parsing** — trace `parseSnapshotRow`; does it detect a row whose content was altered after commit?
4. **Event commit** — confirm events, not just ledger postings, are written through the same immutable append path.
5. **Mutation probe** — attempt to rewrite a committed row through any public path and observe whether it is rejected.
6. **Tamper evidence** — check that an altered row fails integrity verification rather than being silently accepted.
7. **Replay read** — confirm a reload of committed state reproduces the original rows exactly.
8. **Evidence and settlement** — does a fixed-seed 365-day year show committed rows immutable, or is post-commit mutation silently accepted or only logged?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** post-commit mutation may be silently accepted or only logged, so immutability may be advisory rather than enforced. Specifically verify:

- `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` — find its live callers; does it write rows that cannot be rewritten after commit?
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` — does it reject or flag a tampered row, or accept it silently?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Search for any code path that updates an existing committed row in place rather than appending, and record it.
- Confirm an integrity failure blocks the read instead of merely emitting a log.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the post-commit immutability lens directly changes them. The lens is whether immutable commits are live, observable and correctly enforced.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/postcommit-immutability-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
