# Prompt: The field-delta-codec farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the live GridChunkDelta replay codec is what persistence uses, not the bench snapshot-delta codec**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Grid snapshots` — snapshot/restore round-trips and the fixed grid cadence.
- `lat.md/spatial-internals.md#Delta encoding` — the deterministic dirty-chunk delta encoding contract.
- `lat.md/persistence-formats.md#Grid snapshots` — how grid records bind to phase commits.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and which codec replay is supposed to use.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Take mid-season snapshots under `bun run farmbench smoke --seed 1`, stop and replay from the persisted record, and compare rasters and final checksum; use `bun test tests/unit/engine/grid-tick-wiring.test.ts` plus a `persistGridSnapshots`/`readLatestGridSnapshots` harness as probes. The audit is not about whether the farm is broadly profitable; it is about whether the codec used by persistence is the one actually exercised by replay.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see snapshot ids, checksums and a replay path before it acts?
2. **Dirty chunks** — does a tick mark the correct 2D grid chunks dirty for each layer?
3. **Field delta encode** — does the live codec pack sorted dirty chunks with per-chunk lengths and a deterministic payload?
4. **Field delta decode** — does replay restore a byte-identical raster without mutating the base, rejecting geometry mismatches?
5. **Persistence call** — find the live caller that writes grid records; does it carry the field-level delta, not the bench delta?
6. **Bench codec check** — confirm the snapshot-delta module is a bench helper only, not the persistence path.
7. **Replay** — stop and replay a seeded season from the persisted record; do rasters and final stateHash match the uninterrupted run?
8. **Evidence and settlement** — does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** replay uses one codec while tests exercise the other. Specifically verify:

- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` — does persistence actually encode with this `grid-chunk-delta-v1` record? Find its live callers.
- `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` — is the replay/decode path reached from a real session, or only from unit tests?
- `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` — does it write the field-level delta record produced by `encodeFieldDelta`?
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta` — is this the shared deterministic codec used inside the field delta, or a separate bench-only path?
- `src/farmbench/engine/spatial/io.ts#snapshotGrid`, `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots` — do snapshot/restore and persisted read agree on one codec?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_grid_status` tool (`src/farmbench/tools/registry/observability.ts`) must expose snapshot ids, layer, dirty-chunk ids and checksums so a codec mismatch or lost chunk is observable in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit archive bundles, migrations or ledger replay except where a grid delta directly changes them. The lens is whether the persisted replay codec is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/15-field-delta-codec-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
