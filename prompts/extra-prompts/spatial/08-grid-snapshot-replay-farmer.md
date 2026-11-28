# Prompt: The grid-snapshot-replay farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: grid snapshots round-trip through a real SQLite commit and replay**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Grid snapshots` — snapshot/restore round-trip with checksums and the fixed grid cadence.
- `lat.md/persistence-formats.md#Snapshot storage module` — the SQLite storage module that writes and reads snapshot records.
- `lat.md/persistence-formats.md#Grid snapshots` — how grid records are bound to phase commits.
- `lat.md/architecture.md#Run lifecycle` — where `endPhase` commits a snapshot to the run store.
- `lat.md/simulation.md` — the four-phase clock that fixes when snapshots are taken.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what grid-snapshot replay is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent takes a grid snapshot mid-season, lets the run commit it to SQLite, stops and replays from the persisted record, then checks that restored rasters and final stateHash match the original run. It does not chase varieties, trade grain or run livestock — persisted replay fidelity is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether grid snapshot persistence and replay are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see grid snapshot ids, checksums and a replay path through the public tool surface?
2. **Snapshot** — drive `snapshotFieldGrid`; does it produce a checksummed record for the field's live grid world?
3. **In-memory round-trip** — drive `restoreFieldGrid`; does it restore byte-identical rasters and reject a tampered checksum?
4. **Delta encoding** — drive `encodeFieldDelta`; are dirty chunks sorted and the payload deterministic across replays?
5. **SQLite commit** — find the live caller of `persistGridSnapshots`; does a real `endPhase` commit write grid rows, not just a unit test?
6. **Persisted read** — drive `readLatestGridSnapshots`; does it read the newest snapshot, verify hashes and order by field?
7. **Replay** — stop and replay a seeded season from the persisted record; do restored rasters and final stateHash match the uninterrupted run?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or was only the in-memory round-trip verified?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** only in-memory round-trips were verified; persisted replay lacks runtime confirmation. Specifically verify:

- `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid`, `#restoreFieldGrid` — find their live callers; do they run during a real session commit and replay?
- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` — is the field-level delta used by the persisted record, or only asserted in tests?
- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots` — are both reached from a real run-store commit and replay path?
- `src/farmbench/runner/session-commit.ts#commitSessionPhase` — does phase commit actually pass grid snapshots to storage?
- `src/farmbench/runner/dispatcher.ts#invokeTool` — is there a dispatchable replay path that restores persisted rasters?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit archive bundles, migration tooling or ledger replay except where a grid snapshot directly changes them. The lens is whether grid snapshot persistence and replay are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/08-grid-snapshot-replay-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
