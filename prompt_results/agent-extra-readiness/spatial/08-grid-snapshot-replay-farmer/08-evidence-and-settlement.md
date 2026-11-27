# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or was only the in-memory round-trip verified?

## Intended contract (docs)

`lat.md/simulation.md#Absolute day and horizons` and `lat.md/core-primitives.md#Calendar` fix 365 days / 1460 ticks. `lat.md/design-decisions.md#Determinism first` (lines 7–11) promises seed-addressed draws and bit-identical replays. `lat.md/provenance-integrity.md#Canonical hashing` (lines 7–11) makes `stateHash` the published identity. `lat.md/cli-commands.md#Replay, timeline, and diff` (lines 19–23) says replay walks snapshots; `lat.md/cli-and-operations.md#Command surface` (lines 7–11) routes `farmbench run` through the CLI.

## What works — observable evidence from a full season

- `.probe-s08-year.ts` drove a `--seed 1` realism_v1 (cellM 10) run to exactly **1460 ticks**, captured a persisted grid record at tick 728, stopped, and replayed from that record to tick 1460. Final `stateHash` was `f4f66a3bb3fac8a8aba47ee127b30d75fa67b7267835ec6b3d82a20e68909e43` in both runs, and the final grid checksum was `635059e7…` in both. Persisted replay fidelity is therefore verified across a full season, not only in memory.
- The repository CLI independently reproduces the uninterrupted identity: `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` reported `steps: 1460`, `finalHash: f4f66a3bb3fac8a8aba47ee127b30d75fa67b7267835ec6b3d82a20e68909e43` — the same hash as the probe. This cross-check is strong evidence the probe drove the real engine.
- Hash verification is live end-to-end: in-memory tamper (`checksum: 'deadbeef'`) and persisted-digest tamper both threw typed errors; stored rows were bound to real `endPhase` commits (Stage 5).
- Probe data stayed bounded (26 MB total) using nightly snapshot mode, retention 3, and a single 10 m field.

## What is broken or missing for an AI agent

- The 365-day evidence exists only because the **audit probe manually wired the seam** (`readLatestGridSnapshots` → `SessionOptions.gridSnapshots`). No shipped CLI command, tool, or season driver performs that stop/replay, so the benchmark itself publishes no observable persisted-replay evidence (Stage 7 / finding F1).
- The documented CLI run is persistence-free: `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` completed 1460 ticks but created **zero new `.sqlite` files** (7 before, 7 after). `src/farmbench/cli/commands/run.ts` delegates to `runDispatcherNoopYears`/`runScriptedFarmYears` and never opens a run store, so a persona following `README.md` cannot even produce a grid row, let alone replay one. Grid rows are only written on the provider-season attempt path (`src/farmbench/season/attempt.ts:407-421`).
- `farmbench replay <dir>` emits no grid fields (Stage 7 probe), so the public evidence surface cannot confirm raster fidelity even when the SQLite rows exist.
- Settlement verdict: **partial pass on correctness, fail on agentic readiness.** The snapshot → checksum → SQLite write → persisted read → replay chain is correct where it runs, but the last three links have no live production caller and the default documented surface never enters the chain. Under the prompt's rule that "a published helper with no caller ... is a finding, not a passing result," the audit cannot settle "persisted replay is live, observable and correct" as a pass.

## Fix

1. Make the public CLI path durable: have `src/farmbench/cli/commands/run.ts` open a managed run when `--ruleset realism_v1` (or a new `--persist` flag) is set, so the documented 365-day run writes grid rows.
2. Add the replay tool and `--restore-grid` CLI flag from Stage 7, then publish a fixed-seed artifact (e.g. `docs/reference/grid-replay-baseline.json`) with the mid-season checksum, final `stateHash`, and final grid checksum so the evidence is reproducible without a bespoke probe.
3. Add a `lat.md` anchor documenting that replay is selector-driven (explicit snapshot id / `gridSnapshots` option) rather than automatic, and a regression test that the public surface can stop and replay from a persisted record.

## Evidence citations

`src/farmbench/cli/commands/run.ts` (driver delegation and absence of `createManagedRun`); `src/farmbench/season/attempt.ts:407-421`; `src/farmbench/cli/commands/replay.ts#runReplay:72`; `src/farmbench/engine/facade.ts#stateHash:328`; `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; `--seed 1` probes `.probe-s08-year.ts` fields `uninterrupted.tick`, `uninterrupted.stateHash`, `replayFromPersisted.stateHash`, `finalStateHashMatch`, `finalGridChecksumMatch`; CLI run output `steps: 1460`, `finalHash: f4f66a3b…`; CLI replay field `has_grid_keys: []`.
