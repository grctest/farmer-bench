# Stage 8 — Evidence and settlement

**Verdict: FAIL.** In-memory evidence proves the write codec is live and the decode primitive is sound, but also proves replay diverges; no fixed-seed 365-day season evidence was obtainable in this environment.

**Doc intent.** `lat.md/validity-evidence.md#Baselines` and `lat.md/scripts-and-tooling.md#Bench and docs` describe deterministic year-proof/regression evidence; the prompt asks whether a season proves the persisted codec round-trips or only the other codec was tested.

**Source-verified.** The persisted codec is exercised by `persistGridSnapshots` (`grid-snapshots.ts:35-64`), `readLatestGridSnapshots` (`:81-109`), `restoreGridSnapshotsForReplay` (`:163-187`) and the CLI replay route (`cli/commands/replay.ts:104`). `grid-chunk-delta-v1` records are verified by SHA-256 on read (`:101-106`) and their inner `grid-delta-v1` payload by FNV-1a (`snapshot-delta.ts:109`). The unit probe named by the prompt (`tests/unit/engine/grid-tick-wiring.test.ts`, `encodeFieldDelta` at `:430`) exercises the **other** helper — the one with no live caller. So the existing test suite can pass while the persistence replay path corrupts clean chunks.

**Runtime-probed.** All numbers in this folder come from the Node/`node:sqlite` probes: 18 deltas persisted, hash verified, `decodeFieldDelta` round-trip and geometry rejection, and the clean-cell 77→0 replay divergence. `bun test …`, `bun run farmbench smoke --seed 1`, and a 365-day replay were **not** run, so no claim about final `stateHash` equality across a full season is made.

**Agent impact.** The benchmark can publish reproducibility evidence for the scripted year while the realism replay codec is silently lossy; an agent replaying a season gets different field truth.

**Fix.** Add a fixed-seed persistence replay check to `bun run check`/`reference:check` that compares per-cell rasters (not just hashes of the corrupted world), and wire it into `scripts/bench/year-proof.ts`.
