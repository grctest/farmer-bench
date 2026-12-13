# Verification

## Evidence setup

- Seeds: 1 (and 2 where a second seed illustrates separation).
  Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No `bun test`, no check chain, no model provider.
  Evidence class: `source-verified` only.
- No file outside this target folder was modified.

## What was verified (source)

- Catalog content hash: `catalog/loader.ts#hashCatalogBundle:421-456`,
  `#catalogFingerprint:163-180`, `#loadCatalogBundle:202-419`.
- Pin recorded: `facade.ts#createRun:146-228` (221-227),
  `run-store.ts#createRun:328-347`, `run-manifest.ts#writeRunManifest:53-74`.
- Pin refused: `facade.ts#restoreRun:260-288` (262-266) - and that it has no
  caller outside the facade.
- Pin bypassed: `replay.ts:221-232`, `replay.ts:345-356`,
  `manager.ts:1542-1552`, `orchestration.ts:238`, `dispatcher.ts#createSession:389-490`.
- Config provenance: `RunManifest` (`run-manifest.ts:17-27`),
  `ResultProvenanceSchema` (`results.ts:190-232`), `rulesHash` =
  `canonicalHash(runConfig)` (`attempt.ts:332`), run id `scoredRunId`
  (`run.ts:76-83`), second `createRun` (`run.ts:113`) vs the executed run
  (`scripted.ts:248-258`).
- Publication gate: `gates.ts#evaluateFairness:654-744`, V10/V12 emission
  (`gates.ts:531-549`), `bundles.ts#detectAdapterDrift:86-128`,
  `disclosure.ts:191`, `publish-gate.ts:47-127`.
- Replay pin: `with-single-run.ts:33-79`, `replay.ts:189-287`, `321-385`,
  `verify-run.ts:12-44`.
- Board separation: `season/reports.ts#joinBoardViews` (`MIXED_BOARD_SOURCES`)
  per `lat.md/validity.md:75`.

## What was not verified

- No catalog file was swapped and no run was reopened at runtime; all
  consequences are derived from the call graph and the hash inputs.
- No board was published or mixed; the V1 catalog gap is argued from the
  evidence fields, not observed.
- The UNIQUE collision on a second scored run with the same driver+seed was
  not executed; it follows from the `run_meta` primary key.

## Search queries used

- `rg -n "loadCatalogBundle|catalogHash" src/farmbench src/_elysia/app/src`
- `rg -n "restoreRun\(" src`
- `rg -n "detectAdapterDrift|assertSameAdapterEntry|compareRunArchives" src scripts`
- `rg -n "rulesHash|catalogHash" src/farmbench/season src/farmbench/runner/results.ts`
- `rg -n "runId:" src/farmbench/season`
- `rg -n "scoredRunId|persistScoredRun|runScriptedFarmYears" src/farmbench/cli/commands/run.ts`

## Evidence summary

The catalog is content-pinned and recorded, and the one guard that enforces it
(`restoreRun`) is unwired; run identity and the persisted opening are not bound
to configuration. Verdict: **Partially functional** - Medium 2, Low 3.
