# Findings and fixes — pilot and human-baseline farmer

Severity: P0 blocks correctness/auditability, P1 misses a documented guarantee, P2 hardening.

## F1 (P1) — `get_human_baselines` reads an unwritten state seam
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts` `get_human_baselines` returns `state.humanBaseline?.records ?? []`. `rg humanBaseline src/farmbench/engine` finds only the type and invariant validation — no writer. Real records live in `<dataDir>/human-baselines/records.json` (`src/farmbench/season/human-baseline.ts#humanBaselineRecordsPath`).
- **Live-caller chain**: tool registry → `advancedSystemsToolEntries` → handler.
- **Observed**: probe `tool: {"phase":"*","readOnly":true,"domain":"human_baseline"}`; code inspection shows `records` is always empty.
- **Fix**: have the handler load `readHumanBaselineRecords(loadSettings().dataDir)` (or populate `state.humanBaseline` from that store at session start) so the documented read surface returns stored records; keep the shape advisory.

## F2 (P1) — Pilot grouping keys on `modelKey` only
- **Where**: `src/farmbench/season/pilot.ts#evaluatePilot` groups by `attempt.modelKey`; season medians group by `JSON.stringify([provider, modelKey])` (`src/farmbench/season/orchestration.ts#modelGroupKey`).
- **Live-caller chain**: `runPilotReportCli` → `pilotAttemptsFromManifests` → `evaluatePilot`.
- **Observed**: code inspection. Two providers serving the same model name merge into one pilot model stat while the season board keeps them apart.
- **Fix**: add `provider` to `PilotAttempt` (from `AttemptManifest.provider`) and group by provider+modelKey, matching `medianNavByModel`.

## F3 (P2) — Duplicate pilot attempts are silently merged
- **Where**: `evaluatePilot` builds `repeatsPerSeed` from a Set of `runNumber`; duplicate rows with the same seed/run are not rejected.
- **Fix**: reject or de-duplicate duplicate `(modelKey, seed, runNumber)` entries before summarizing.

## F4 (P2) — `modelRowsExclusionBasis` cannot observe the 'derived-from-kind' path
- **Where**: `buildHumanBaselineReport` throws on the first non-human record, so `modelRowsExclusionBasis` returns `'rejected-at-ingest'` for every builder-produced report.
- **Fix**: document the behaviour or expose a kind-classification helper that accepts mixed rows without publishing them.

## F5 (P2) — `pilot-report` defaults to unverified archives
- **Where**: `src/farmbench/season/cli.ts#runPilotReportCli` reads with `verifyArchives: false` unless `--strict-archives` is passed.
- **Fix**: default to `readPublicationSeasonManifest` and add an explicit `--no-verify-archives` diagnostics flag.

## Checks that did not run
- No live provider; `runPilotReportCli` was not executed end-to-end (it requires a season manifest on disk). The manifest reader path was exercised in the season-close report.


## Implementation status

Implementation verified 2026-12-31 against the current tree.

### F1 (P1) — Implemented and verified
- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/tools/registry/advanced-systems.ts` `humanBaselinesTool` handler now calls `readHumanBaselineRecordsSync(loadSettings().dataDir)` and falls back to `state.humanBaseline?.records`; the shared `src/farmbench/persistence/human-baseline-store.ts` (moved from `season/` during the regression review to satisfy the architecture layer rule) owns `humanBaselineRecordsPath`, `isHumanBaselineRecord`, and the sync reader; `src/farmbench/season/human-baseline.ts` re-exports the path/reader and uses the shared store.
- **Evidence**: `tests/unit/tools/human-baselines-tool.test.ts` — `get_human_baselines reads persisted records > returns stored records and stays read-only` (writes a record to a temp data dir, invokes the tool, asserts it is returned; also asserts `readOnly`/`phase: '*'`). Existing `tests/unit/runner/advanced-systems-status-tools.test.ts` still passes.

### F2 (P1) — Implemented and verified
- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/season/pilot.ts` — `PilotAttempt.provider`, `PilotModelStats.provider`, `evaluatePilot` groups by `[provider, modelKey]`, sorts by provider then modelKey, computes `repeatsPerSeed` over provider+model groups, and hashes `provider` into the report fingerprint.
- **Evidence**: `tests/unit/season/pilot-evaluation.test.ts` — `groups provider+modelKey so two providers serving one model stay apart` (two providers × 5 attempts yield two separate model rows); `manifests project into pilot attempts without provider calls` now asserts `provider: 'mock'`.

### F3 (P2) — Implemented and verified
- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/season/pilot.ts` `evaluatePilot` — rejects duplicate `(provider, modelKey, seed, runNumber)` attempts with a `RangeError` instead of silently merging them.
- **Evidence**: `tests/unit/season/pilot-evaluation.test.ts` — `rejects duplicate (provider, modelKey, seed, runNumber) attempts`.
- **Cross-report follow-up (regression review)**: the season orchestration close path legitimately emits a harness-failure attempt and its same-seed replacement, which share `(provider, modelKey, seed, runNumber)` but have distinct `runId`s. Duplicate rejection keyed only on the tuple threw `duplicate pilot attempt` for such seasons. `PilotAttempt` now carries the optional `runId` from the manifest, and the duplicate identity includes it, so true duplicate rows are still rejected while replacement pairs stay distinct. Evidence: `tests/unit/season/pilot-evaluation.test.ts` — `keeps a harness-failure replacement distinct from its original attempt`.

### F4 (P2) — Implemented and verified
- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/season/human-baseline.ts` — new pure `classifyHumanBaselineRecords` helper returns `humanRecords`, `foreignKinds`, a kind-derived `modelRowsExcluded`, and the observable `exclusionBasis` (`derived-from-kind` for mixed rows, `rejected-at-ingest` for human-only), without publishing foreign rows; `buildHumanBaselineReport` now derives its `modelRowsExcluded` flag through that helper and still throws on mixed input.
- **Evidence**: `tests/unit/season/human-baseline.test.ts` — `classifies mixed rows by kind without publishing them`.

### F5 (P2) — Implemented and verified
- **Status**: Implemented and verified.
- **Files/symbols**: `src/farmbench/season/cli.ts` `runPilotReportCli`/`parsePilotReportOptions` — default manifest path is now `readPublicationSeasonManifest`; `--no-verify-archives` selects the diagnostic `readSeasonManifest(..., { verifyArchives: false })`; `--strict-archives` remains accepted as the explicit default and is rejected when combined with `--no-verify-archives`. Docs: `lat.md/cli-commands.md` and `lat.md/season-workflows.md`.
- **Evidence**: `tests/unit/season/pilot-report-cli.test.ts` — `rejects an unsealed bundle unless --no-verify-archives is passed` (default exits 1 with `archive seal`, diagnostic flag exits 0 and returns the `pilot_report` envelope, conflicting flags exit 2).

### Comparable impact
- Pilot report fingerprints now include `provider`, so pilot fingerprints for two-provider seasons change; pilot reports are advisory and never published ranked artifacts.
- No ranked artifact, golden fixture, or season-board hash is touched.

### Checks that could not complete
- `bun run types` (`tsc --noEmit`) aborted after ~17 minutes with `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory`, exit code SIGABRT; a targeted `bunx tsc --noEmit ...` also exceeded its 120s timeout (exit 124). Neither is a pass. All changed code paths were exercised by the targeted Bun tests above.
- `lat check` runs but the repository has 295 pre-existing errors; filtering for the touched files shows no remaining errors after updating `lat.md`.
