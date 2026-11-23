# Step 6 — Validation evidence

All commands were read-only. The shell had no `bun` on `PATH`; the binary at `/workspace/.tools/bun` (v1.4.4) was used, and `bun run` scripts dispatch through the repository's local `node_modules/.bin/bun` (v1.3.14, matching `package.json:6`). `lat check` was run via the available `lat` CLI at `/home/opencode/.npm/_cacache/_npx/ae5daf321c26c2fa/node_modules/.bin/lat` and cross-checked with the harness `lat_check` tool. No command was re-run after modifying the repository, because nothing was modified.

## 6.1 `bun run api:check` — PASS

```
$ bun run scripts/generate-api-manifest.ts --check
public API manifest matches 1000 exports
exit=0
```

The manifest is current for `index.ts` (1000 exports, fingerprint `66ec2dfc...e6510d4`). This check cannot detect the engine-entry-point drift in F-01/F-02 because it only inspects `index.ts` runtime keys (`scripts/generate-api-manifest.ts:14-22,28-42`).

## 6.2 `bun run unused-exports` — PASS

```
$ bun run scripts/check-unused-exports.ts
Checked 244 accepted unused exports (5 removed; run --update)
exit=0
```

The ratchet is green; the accepted baseline lives in `scripts/unused-exports-baseline.json` (251 lines / 244 entries). None of the seven F-01 livestock stress symbols or the two F-02 advisories symbols appear in the baseline — they are regarded as used (barrel re-exports count as usage). This confirms the F-01 gap is a curation/aggregation problem, not dead code.

## 6.3 `bun run orphans` — PASS

```
$ bun run scripts/check-orphan-modules.ts
Orphan-module check passed (281 engine files).
exit=0
```

No engine module is unwired. `scripts/check-orphan-modules.ts:11-15` excludes `index.ts`, `public-engine.ts`, and `engine/index.ts` as barrels, so this does not mask the F-01/F-02 drift.

## 6.4 `bun run check` — FAIL (environment/git ownership, before API gates)

The aggregate chain (`package.json:15`) ran `lint` (Biome: 295 warnings, 1 info, no errors, "Checked 1183 files in 3s. No fixes applied.") and then failed at the second gate, `file-size`:

```
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
error: Command failed: git ls-files -z --cached --others --exclude-standard
  at checkExecSyncError (...)
  at /workspace/farmer-bench/scripts/check-file-length.ts:21:18
Bun v1.3.14 (Linux x64)
error: script "file-size" exited with code 1
error: script "check" exited with code 1
exit=1
```

`scripts/check-file-length.ts:21` shells out to `git ls-files`; the failure is caused by the sandbox's file ownership (`/workspace/farmer-bench` git dir owned by root while the process runs as `opencode`), not by source or API drift. A retry injecting `safe.directory` via non-persistent `GIT_CONFIG_*` environment variables (no git config file change) progressed past file-size but exceeded the command timeout during the later `test` stage, so a full green aggregate run could not be captured in this environment. Note this as an environment blocker, not a code finding. The API-relevant sub-gates `api:check`, `unused-exports`, and `orphans` are independently green (6.1-6.3).

## 6.5 `lat check` — FAIL (14 pre-existing errors, none in API docs)

```
- lat.md/agent-readiness.md:49: broken link [[prompts/environmental-prompts/README.md]] — repository file not found
- lat.md/machinery-labor.md:29: broken link [[.../labour-management.ts#resignationRisk]] — symbol not found
- lat.md/machinery-labor.md:29: broken link [[.../labour-management.ts#moraleBand]] — symbol not found
- lat.md/tool-domains.md:47: broken link [[.../registry-livestock-bees-actions.ts#manageBeesStorage]] — symbol not found
- lat.md/weather.md:29: broken link [[.../weather.ts#COMPOUND_DISASTER_CAMPAIGNS]] — symbol not found
- lat.md/weather.md:29: broken link [[.../weather.ts#compoundDisasterSchedule]] — symbol not found
- lat.md/weather.md:29: broken link [[.../weather.ts#activeCompoundDisasters]] — symbol not found
- tests/unit/engine/w6-livestock-environment.test.ts:41: @lat: [[unit-engine#Livestock environmental seams]] — no matching section
- tests/unit/engine/wave-i-certifications-programs.test.ts:46,257,444: three @lat refs — no matching sections
- tests/unit/tools/p0-land-integrity.test.ts:106: @lat ref — no matching section
- lat.md/agent-readiness.md:63: leading paragraph 489 chars (max 250)
- lat.md/tests/unit-engine.md:1915: leading paragraph 321 chars (max 250)
14 errors found
exit=1
```

None of the four focus docs (`public-api.md`, `api-barrels.md`, `scripts-and-tooling.md`, `architecture.md`) appears in the failure list; the curated-surface documentation graph itself is valid. These 14 errors are pre-existing and outside this audit's read-only scope; they are recorded in [findings-and-fixes.md](findings-and-fixes.md) as F-07 (out-of-scope, no fix proposed here).

## 6.6 Summary

| Gate | Result | Key output |
|---|---|---|
| `bun run api:check` | PASS | `public API manifest matches 1000 exports` |
| `bun run unused-exports` | PASS | `Checked 244 accepted unused exports` |
| `bun run orphans` | PASS | `Orphan-module check passed (281 engine files)` |
| `bun run check` | FAIL (env) | `file-size` aborts on git dubious ownership; lint clean (warnings only) |
| `lat check` | FAIL (pre-existing) | 14 errors; none in the four API focus docs |
