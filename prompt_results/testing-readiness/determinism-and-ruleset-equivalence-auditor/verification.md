# Verification log — determinism and ruleset-equivalence auditor

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount EIO). No workspace file was changed.

Runtime-probed (R):
- `createRun` variants (same process): default `stateHash 09ca647bb41fbcf6…`; explicit `standard, spatial:{cellM:10}, livestockDetail:'herd'` → `09ca647bb41fbcf6…`; `realism_v1` + cohort → `3d17057686e41028…`; `realism_v1` + `cellM:1` → `3d17057686e41028…`.
- `createSession` probe: before `09ca647b…`, after `99ff83615bcb6e16…`, fresh `canonicalHash` `99ff83615bcb6e16…` → no stale cache.
- `uniform('1','weather',1,'Morning',0)=0.15094962153158265`; `uniform('1','markets',1,'Morning',0)=0.8681157630454662`; `RNG_STREAMS.length=80`.
- `runScriptedFarmYear('1'|'2')` → `6049230ff66fb467…` / `5d97fa920e95b0df…`, matching `docs/reference/scripted-year-baseline.json`.
- CLI no-op and manual dispatcher no-op → `26d5020f7abf0caa…` in both call styles.
- `evaluateDisasterAid` and other domain probes belong to other audits; not reused here.

Source-verified (S): `core/rng.ts`, `core/canonical.ts`, `engine/facade.ts`, `engine/tick.ts`, `engine/systems.ts`, `engine/run-config.ts`, `season/manager.ts`, `validity/gates.ts`, `validity/nightly-harness.ts`, `validity/metamorphic.ts`, `validity/calibration.ts`, `engine/verification.ts`, `runner/dispatcher.ts`, `tools/registry.ts`, plus the determinism/ruleset/validity `lat.md` docs and `README.md`.

Not run: multi-process/locale comparisons, metamorphic harness execution, `bun test tests/golden`, `bun run reference:check`, `lat check` (CLI not on PATH/mount EIO). These are not claimed as probes.
