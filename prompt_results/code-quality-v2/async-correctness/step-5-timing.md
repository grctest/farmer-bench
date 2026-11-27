# Step 5 — Keep timing out of state

Ensure no elapsed time, timestamp or wall-clock value enters state or a canonical hash.

## Source-verified timing boundaries

`grep -rn "Date.now\|new Date(" src --include=*.ts` → 39 hits. Classification (all source-verified):

- **Logging only**: `logging.ts:47` timestamp.
- **Persistence metadata (DB columns, not canonical state)**: `run-store.ts:438,661,683,869,922,993`, `snapshot-storage.ts:93`, `run-manager.ts:94`, `run-manifest.ts:63`, `run-directory.ts:181`, `persistence-formats.md:21-27`. These are `created_at`/`acquired_at` columns and lock records; snapshots hash `state_json` (`run-store.ts:869` passes `stateJson, stateHash, new Date().toISOString()` separately), so the timestamp is not part of `stateHash`.
- **Provider telemetry**: `ollama.ts:71,126` and `openrouter.ts:100,152` measure `latencyMs` from `Date.now()`; `session.ts:603` uses an injectable `telemetryNow`; `types.ts:107,135` accept `nowMs` with `Date.now()` default for `Retry-After` HTTP-date parsing.
- **Season reports**: `season/cli.ts:123,745,786`, `manifests.ts:126,187`, `human-baseline.ts:314,334`, `progress.ts:47`, `reports.ts:148`, `validity/performance.ts:488` — `generatedAt`/`createdAt`/`at` fields.

`lat.md/code-quality-improvements.md:19-25` documents that `season/manifests.ts#attemptContentHash` hashes an explicit scored-core projection and that `latencyMs`, `attemptWarnings`, `telemetryErrors`, `observerErrors` and `contextError` are evidence only, excluded from `contentHash`/`archiveSeal`; `sealManifestContentHashes` sorts attempts by `runId`. `provenance-integrity.md:7` states wall-clock/environment telemetry is deliberately excluded from scored hashes.

`src/farmbench/core/rng.ts:7-91` (`RNG_STREAMS`) and `uniform` (`:98-106`) are the only in-state randomness source; no `Math.random` executable code exists in `src/` (determinism audit step 1).

## Runtime-probed

`bun run golden` EXIT=0, `bun run reference:check` EXIT=0; repeated seed-1 probes were byte-identical (determinism audit step 3). These would fail if wall-clock values reached canonical state.

## Verdict

No timing value was found in state or a canonical hash. Do not change the evidence timestamps — removing them would degrade diagnostics without improving determinism.
