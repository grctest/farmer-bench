# Stage 6 — Re-run probe

Run the same fixed seed twice and compare hashes, frames and manifest byte-for-byte.

## Intent

`lat.md/design-decisions.md#Determinism first` promises bit-identical replays; `lat.md/simulation.md#Determinism` says seed-addressed draws keep replays bit-identical; `lat.md/provenance-integrity.md` promises a verifiable chain. The agent persona re-runs `--seed 1`, captures the canonical hash and replay timeline, and expects the sealed manifest to match frame-for-frame.

## What works

- **CLI stdout is byte-identical.** Two runs of `bun run farmbench run --seed 1` were captured and `cmp`'d: `IDENTICAL`. Both printed `{"seed":"1","steps":1460,"finalHash":"21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015","navCents":20052656}`.
- **Per-tick frames are bit-identical.** Probe C drove two seed-1 years through `createSession` + `invokeTool('end_phase')` (the same loop as `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:92-102`), collecting `stateHash(session.run.state)` each tick: opening `fb1aed98…`, final `21cf24d5…`, 1460 frames, `framesBitIdentical: true`.
- **Hash identity holds across the fresh-state path** (probes A/C): `canonicalHash`, `canonicalHashCached`, `stateHash` and `snapshot().stateHash` agree on an unmutated seed-1 opening state.

## What is broken or missing

- **No manifest exists to compare.** After both `farmbench run --seed 1` commands, `FARMBENCH_DATA_DIR` did not exist and `find … -type f` returned nothing. `src/farmbench/cli/commands/run.ts#runRunCommand` only prints `runDispatcherNoopYears`/`runScriptedFarmYears` result JSON (lines 188-238); it never opens a `RunStore`, never calls `writeRunManifest`, so there is no sealed artifact and no frames read back from disk. The "re-run and verify the sealed manifest matches frame-for-frame" step is impossible from the documented command.
- **Even if sealed, manifest bytes would not match.** Probe C: the same state sealed twice produced equal `stateHash` but different bytes because `writeRunManifest` stamps wall-clock `createdAt` (`src/farmbench/persistence/run-manifest.ts:63`). A byte-for-byte manifest comparison across two re-runs would fail deterministically.
- **The provider-free alternative is broken.** `bun run farmbench season --season probe10 --provider mock --model mock --seed 1 --days 4 --runs 1` exited 1 with `Season report build failed … /score/opening must NOT have additional properties`; only a partial `seasons/~probe10/manifest.json` was written, not a run-replay directory.

## Fix

1. Add a single public operator command (e.g. `farmbench replay-run --seed 1`) that creates a managed run directory, opens the store, passes `SessionPersistence` to `createSession`, drives the year, finalizes the score, then calls `writeRunManifest` + `writeRunArchiveManifest`. Document it in `README.md` and `lat.md/cli-and-operations.md#Command surface` as the reproducible-run entry point.
2. Make the sealed manifest deterministic across identical seeds (see [05-manifest-sealing.md](05-manifest-sealing.md)) and add a regression test asserting two `--seed 1` seals are byte-identical.
3. Fix the mock-season score schema mismatch (finding F5) so the provider-free season path can also produce a complete manifest for the re-run comparison.

See findings F1, F4, F5 in [findings-and-fixes.md](findings-and-fixes.md).
