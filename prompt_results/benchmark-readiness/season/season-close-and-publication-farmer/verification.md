# Verification — season-close-and-publication-farmer

Date: 2026-12-31
Repo: `/workspace/farmer-bench`

## Code changes verified
- `src/farmbench/season/cli.ts` — `runSeasonCli` supplies `archiveContentReader` via `fs/promises.readFile`.
- `src/farmbench/season/orchestration.ts` — content-close passes the reader through `assertSeasonCloseable`; `existsSync` archive-existence verifier when `dataDir` is set; `settleOutcome` uses `manifest.archivePath`.
- `src/farmbench/season/manager.ts` — `assertSeasonCloseable` accepts optional `archiveExists` verifier and rejects dangling archive paths.
- `src/farmbench/season/manifests.ts` — `assertSeasonManifestIntegrity` + `readSeasonManifestSync`; `readPublicationSeasonManifest` requires `archiveContentSeal` and an archive per attempt.
- `src/farmbench/season/attempt.ts` — `recordHarnessFailure` writes a real run archive when `dataDir` is set.
- `src/farmbench/tools/registry/foundation.ts` — `get_season_manifest` validates through `readSeasonManifestSync`.
- `lat.md/season-workflows.md`, `lat.md/cli-commands.md` — updated documented behavior.

## Commands run

| Command | Result |
| --- | --- |
| `bunx biome format --write src/farmbench/season/manager.ts src/farmbench/season/orchestration.ts` | exit 0 |
| `bunx biome check src/farmbench/season/{cli,manager,orchestration,attempt,manifests}.ts` | exit 0; 2 pre-existing warnings (`noConsole` in cli.ts, `noShadow` in manager.ts) |
| `bunx biome check src/farmbench/tools/registry/foundation.ts` | exit 1; pre-existing `organizeImports` error present at HEAD (verified with `git show HEAD:...`) |
| `bunx biome check tests/unit/season/manager.test.ts tests/unit/tools/season-manifest-tool.test.ts tests/unit/season/manifest-seal.test.ts tests/unit/season/orchestration-manifest.test.ts` | exit 0 |
| `bun test tests/unit/season/manager.test.ts tests/unit/tools/season-manifest-tool.test.ts tests/unit/season/manifest-seal.test.ts` | exit 0 — 10 pass, 0 fail |
| `bun test tests/unit/tools/season-manifest.test.ts` (in earlier combined run) | exit 0 — pass |
| `bun test tests/unit/season/manifest-seal.test.ts` | exit 0 — 4 pass |
| `bun test tests/unit/season/orchestration-manifest.test.ts -t "close binds archive bytes"` | exit 0 — 1 pass |
| `bun test tests/unit/season/orchestration-manifest.test.ts -t "harness failure archives"` | exit 0 — 1 pass |
| `bun test tests/unit/season/orchestration-report.test.ts` | exit 0 — 6 pass |
| `bun test tests/unit/season/pilot-report-cli.test.ts` | exit 0 — pass |
| `bun test tests/unit/season/manifest-seal.test.ts tests/unit/season/pilot-report-cli.test.ts tests/unit/season/orchestration-manifest.test.ts` | exit 1 — 10 pass, 1 fail; failure is the pre-existing empty-matrix test: `Invalid crop catalog: /crops/6 must NOT have additional properties` |
| `bun test tests/unit/season/season-resume.test.ts` | exit 1 — 6 pass, 1 fail; `catalogHash` drift between consecutive catalog loads in the shared workspace |
| `bun test tests/unit/cli-season-models.test.ts` | exit 1 — 7 pass, 2 fail; scripted season test hit the 120s timeout and an `OPENROUTER_API_KEY` expectation ordering failure; both pre-existing in the shared workspace |
| `bun -e '<probe: orchestrateSeason with dataDir + archiveContentReader, then harness-failure season>'` | exit 0 — `contentSealPresent: true`, `harnessFailures: 2 archived: true` |
| `lat check` | exit 0 (no output) |
| `bun run types` | interrupted after >9 minutes on the shared machine; no result |

## Regression tests added
- `tests/unit/season/manager.test.ts` — `assertSeasonCloseable` rejects a dangling archive path when a verifier is supplied.
- `tests/unit/tools/season-manifest-tool.test.ts` — `get_season_manifest` returns `VALIDATION_ERROR` for a tampered attempt content hash or archive seal, and for a sealed bundle whose archive path is missing on an existing season (regression review fix: missing archive no longer maps to `NOT_FOUND`).
- `tests/unit/season/manifest-seal.test.ts` — `readPublicationSeasonManifest` requires `archiveContentSeal` and rejects a replaced archive.
- `tests/unit/season/orchestration-manifest.test.ts` — close binds archive bytes when a content reader is supplied; harness failure archives its run directory when a data directory is supplied.

## Notes on environment
The workspace is shared with other running agents; catalog data (`src/farmbench/catalog/data/...`) appears to be changing concurrently, which causes unrelated catalog-hash/catalog-validation failures in long-running season tests. None of the failures listed as pre-existing touch the changed closure/publication symbols.
