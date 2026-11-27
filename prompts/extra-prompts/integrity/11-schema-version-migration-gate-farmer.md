# Prompt: The schema-version migration gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: unsupported schema versions are rejected and forward-only migrations run before any snapshot read or commit**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/persistence-formats.md#Snapshot storage module` — how snapshot rows are loaded and where the v5 watermark gate applies.
- `lat.md/persistence-formats.md#Migrations module` — the forward-only migration table and its single latest-version source of truth.
- `lat.md/invariants.md#Invariant hub` — the assembled state's schemaVersion invariant gate.

From these documents first, understand how the world, the four-phase clock, the relevant persistence contract, and the public tool surface are supposed to work, and what schema-version gating is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a season and commit each session phase, then use the `tests/unit/persistence/run-store.test.ts` harness to open the store at a legacy version and at a future version, attempting a snapshot read and a commit through each. The audit is not about whether the farm is broadly profitable; it is about whether unsupported versions are rejected and forward-only migrations run before every read and commit, observably and correctly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the persistence docs; does the agent see the store's current schema version and the latest supported version?
2. **Version read** — trace `readSchemaVersion`; does it return the authoritative `PRAGMA user_version` on every path?
3. **Legacy-store probe** — open a pre-v5 store; do forward migrations run to the latest version before any snapshot is read?
4. **Future-store probe** — open a store newer than `MIGRATIONS`' latest version; is it rejected rather than silently accepted?
5. **Watermark gate** — confirm the v5 watermark gate is crossed only after migration; can a legacy row bypass the `>= 5` check?
6. **Snapshot read** — trace loading snapshots; does every read entry point call the migration/assert gate first?
7. **Commit gate** — trace committing a session phase; does a legacy or future store block the commit?
8. **Evidence and settlement** — does a fixed-seed `--seed 1` year plus `tests/unit/persistence/run-store.test.ts` show migration-before-read enforced, or can a row slip through?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a legacy row bypasses the v5 watermark gate or a newer schema is accepted — `readSchemaVersion` gates watermarks at `>= 5`, so a read path that skips migration can load pre-v5 rows without the gate. Specifically verify:

- `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` — find its live callers; does every snapshot read and commit consult it before touching rows?
- `src/farmbench/persistence/migrations.ts#MIGRATIONS` — is the table applied strictly forward, and is its latest version the single source of truth for "supported"?
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — does the assembled state's schemaVersion gate reject a legacy or future version before settlement?
- `src/farmbench/persistence/run-store.ts#migrate` — do all read and write entry points call it or `assertCurrentSchema` before reading a snapshot?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `tests/unit/persistence/run-store.test.ts` and `tests/unit/persistence/integrity.test.ts` — does a fixed-seed `--seed 1` probe surface the store schema version and reject an unsupported version before any snapshot read, or is the gate bypassable?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where the schema-version gate directly changes them. The lens is whether version rejection and forward-only migration are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/integrity/schema-version-migration-gate/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
