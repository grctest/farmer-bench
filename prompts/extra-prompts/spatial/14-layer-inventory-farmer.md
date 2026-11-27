# Prompt: The layer-inventory farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: every declared layer and quality channel is allocated, advanced, hashed and persisted, not just moisture**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Grid truth` — the full set of rasters that constitute grid truth.
- `lat.md/spatial-internals.md#Cell addressing and hashing` — which layers the cell checksum covers.
- `lat.md/spatial-realism.md#Grid snapshots` — which layers a snapshot must persist.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what complete layer coverage is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Seed a field under `bun run farmbench smoke --seed 1`, change a non-moisture layer, and watch `get_grid_status` checksums plus a snapshot round-trip; use `bun test tests/unit/engine/grid-tick-wiring.test.ts` and `bun scripts/bench/tick-bench.ts` as probes. The audit is not about whether the farm is broadly profitable; it is about whether every documented layer is live, hashed, persisted and observable.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see the declared layer and quality-channel inventory before it acts?
2. **Allocation** — does grid allocation create a typed array for every name in the layer list, not just moisture?
3. **Advancement** — do M/A/E/N ticks update all running-day quality channels and weights per cell?
4. **Hashing** — change one non-moisture layer; does the cell checksum change, proving the hash covers it?
5. **Persistence** — take a snapshot; are all layers and channels written and restored byte-for-byte?
6. **LOD estimate** — reconcile the estimate layer count with the actual allocation, noting the documented deliberate divergence.
7. **Live caller** — find live callers of the layer inventory; are any layers declared but never advanced or read?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** layers exist in docs but are absent from snapshots or hashes, and the estimate count diverges by design. Specifically verify:

- `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` — is this the authoritative allocation list, and does every name get a buffer? Find its live callers.
- `src/farmbench/engine/spatial/layers.ts#QUALITY_CHANNELS` — are all channels advanced by the tick accumulators and persisted?
- `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS` — is the `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3` count only for the LOD estimate, not the real persisted inventory?
- `src/farmbench/engine/spatial/grid.ts#hashCells` — does the checksum cover the full layer list when grid-tick commits a night?
- `src/farmbench/engine/spatial/io.ts#snapshotGrid`, `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots` — do snapshots iterate every layer and channel rather than moisture alone?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_grid_status` tool (`src/farmbench/tools/registry/observability.ts`) must surface the per-field checksum and all layer/channel values (paged) so a missing layer is observable in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit LOD downgrade policy, delta codecs or zone rollups except where layer allocation and hashing directly change them. The lens is whether the full layer inventory is allocated, advanced, hashed, persisted and observable.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/14-layer-inventory-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
