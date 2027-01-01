# Findings and fixes — season-close and publication farmer

Severity: P0 blocks correctness/auditability, P1 misses a documented guarantee, P2 hardening.

## F1 (P1) — Production close seals the archive *path*, not archive bytes
- **Where**: `src/farmbench/season/cli.ts#runSeasonCli` never passes `archiveContentReader` to `orchestrateSeason`; `sealSeasonArchives` falls back to `canonicalHash({ archivePath })`.
- **Live-caller chain**: `runCli('season')` → `runSeasonCli` → `orchestrateSeason` → `assertSeasonCloseable` / `sealSeasonArchives` → `writeSeasonManifest` (`archiveContentSeal` omitted).
- **Observed**: probe shows `manifest.sealStatus: sealed` with no content seal; `seal.withReader` only fires in the explicit-reader probe.
- **Fix**: pass an `archiveContentReader` in `runSeasonCli` reading each `attempt.archivePath` with `fs.readFile`, so the bundle binds archive bytes and `readSeasonManifest` re-verifies them.

## F2 (P1) — `get_season_manifest` skips content-hash/seal verification
- **Where**: `src/farmbench/tools/registry/foundation.ts` `get_season_manifest` handler uses `isSeasonManifestBundle` only, not `readSeasonManifest`.
- **Live-caller chain**: tool registry → `foundationToolEntries` → handler → `seasonManifestPath`.
- **Observed**: code inspection; a tampered manifest still renders `OK`.
- **Fix**: call `readSeasonManifest(settings.dataDir, seasonId, { verifyArchives: false })` and map thrown validation errors to `VALIDATION_ERROR`.

## F3 (P1) — `assertSeasonCloseable` checks archive-path presence, not archive existence/validity
- **Where**: `src/farmbench/season/manager.ts#assertSeasonCloseable` checks `attempt.archivePath !== undefined` only.
- **Live-caller chain**: `orchestrateSeason` calls it at close; `writeSeasonReport` `assertReplacementEvidence` separately checks replacement chains.
- **Observed**: probe `close.replaced: 1` with fake `/tmp/y` paths; the fake path satisfied closure.
- **Fix**: verify archive existence/checksum in closure (e.g. require `checkSeasonAttemptArchives` to pass, or thread an `exists`/`verify` hook into `assertSeasonCloseable`).

## F4 (P2) — Publication requires a seal but not an `archiveContentSeal`
- **Where**: `src/farmbench/season/manifests.ts#readPublicationSeasonManifest`.
- **Effect**: when a bundle carries `archiveContentSeal`, publication verifies it; when it does not, a replaced archive still passes. With F1 fixed, require the content seal on publication.
- **Fix**: require `archiveContentSeal` for sealed publication bundles that carry archives.

## F5 (P2) — `writeSeasonReport` requires `attempts`, an undocumented breaking change
- **Where**: `src/farmbench/season/reports.ts#writeSeasonReport`.
- **Observed**: probe `writeReport.noAttempts: threw: writeSeasonReport requires the season attempts to validate replacement evidence`.
- **Fix**: add the requirement to `lat.md/season-workflows.md#Reports` and update any single-argument callers.

## Checks that did not run
- No live model provider; a rewritten 5-attempt / 365-day season was not executed (cost/time); closure/report/cost guards were exercised with the fixed-seed scripted manifests.
- `checkSeasonAttemptArchives` was traced but not run against a real multi-attempt archive set; the CLI archive/verify round-trip was exercised on a fixture run.


## Implementation status (2026-12-31)

All findings are implemented and verified against the current tree.

| Finding | Severity | Status | Files / symbols changed | Verification evidence |
| --- | --- | --- | --- | --- |
| F1 — Production close seals archive path, not bytes | P1 | Implemented and verified | `src/farmbench/season/cli.ts#runSeasonCli` (`archiveContentReader: readFile`); `src/farmbench/season/orchestration.ts#orchestrateSeason` content-close now passes the reader through `assertSeasonCloseable`; `src/farmbench/season/attempt.ts#recordHarnessFailure` writes a real archive and `#settleOutcome` uses `manifest.archivePath` | New test `tests/unit/season/orchestration-manifest.test.ts` — "close binds archive bytes when an archive content reader is supplied" (pass); probe `contentSealPresent: true`; readPublicationSeasonManifest succeeds on the sealed bundle |
| F2 — `get_season_manifest` skips content-hash/seal verification | P1 | Implemented and verified | `src/farmbench/season/manifests.ts#readSeasonManifestSync` (new synchronous hash/seal validator shared with `readSeasonManifest`); `src/farmbench/tools/registry/foundation.ts#invokeE2` now uses it and maps validation failures to `VALIDATION_ERROR` | New test `tests/unit/tools/season-manifest-tool.test.ts` — "rejects a tampered attempt hash or archive seal" (pass); regression review added the missing-archive case so a dangling archive on an existing season returns `VALIDATION_ERROR` instead of `NOT_FOUND` |
| F3 — `assertSeasonCloseable` checks path presence only | P1 | Implemented and verified | `src/farmbench/season/manager.ts#assertSeasonCloseable` accepts an optional `archiveExists` verifier and throws on a dangling archive path; `src/farmbench/season/orchestration.ts#orchestrateSeason` passes `existsSync` when a data directory is present | New assertions in `tests/unit/season/manager.test.ts` — dangling path throws `archive ... does not exist` (pass); data-dir orchestration tests re-verify archives (pass) |
| F4 — Publication requires a seal but not an `archiveContentSeal` | P2 | Implemented and verified | `src/farmbench/season/manifests.ts#readPublicationSeasonManifest` now requires `archiveContentSeal` when attempts exist and an `archivePath` on every attempt | New test `tests/unit/season/manifest-seal.test.ts` — "publication requires an archive content seal and rejects a replaced archive" (pass) |
| F5 — `writeSeasonReport` requires `attempts` but it is undocumented | P2 | Implemented and verified | `lat.md/season-workflows.md#Reports` now documents the required `SeasonReportWriteOptions.attempts` list and the fail-closed replacement-evidence check | Documentation edit; `lat check` exited 0 |

### Intentional behavior changes and comparability impact
- Harness failures now write a real run archive when a data directory is supplied (`recordHarnessFailure` writes `manifest.json` + `archive.json`; orchestration records `manifest.archivePath`). This is required so close-time archive existence/content checks hold for failed attempts and so replacement chains remain publishable. Existing content hashes are unchanged (`archivePath`/`archiveDigest` stay outside `SCORED_ATTEMPT_FIELDS`).
- `assertSeasonCloseable` gained an optional third `archiveExists` verifier; callers that omit it (in-memory unit tests) keep the previous signature/behavior, while orchestration with a data directory verifies archive existence and `runSeasonCli` binds archive bytes into `archiveContentSeal`.
- `readPublicationSeasonManifest` now rejects sealed bundles that omit `archiveContentSeal` or have an attempt without an archive; existing sealed/archived publication bundles continue to pass.

### Checks that could not complete
- `bun run types` was attempted and interrupted after >9 minutes on this shared machine (no output); targeted Bun test runs compile and exercise the changed modules.
- Unrelated pre-existing failures observed in the shared tree during targeted runs (not caused by these changes, reproduced outside touched code): `orchestration-manifest.test.ts` empty-matrix test failing with `Invalid crop catalog: /crops/6 must NOT have additional properties`; `cli-season-models.test.ts` season CLI test timing out at 120s and `OPENROUTER_API_KEY` expectation ordering; `season-resume.test.ts` `catalogHash` drift. Catalog data is being modified concurrently in this workspace.
