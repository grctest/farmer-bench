# Prompt: The CLI verify-and-archive round-trip farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the CLI can inspect, replay, archive, export/import and verify a run without creating side effects, with the documented exit codes and round-trip digests**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the command-line surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/cli-commands.md` — catalog/smoke, leaderboard/report, replay/timeline/diff, single-run helper (guard), archive export/import.
- `lat.md/cli-and-operations.md#Archive and verification commands` — archive, export, import, verify commands and exit-code separation.
- `lat.md/cli-and-operations.md#Verification depth` — `verify-run` domain invariants plus hash/manifest checks.
- `lat.md/persistence-formats.md#Archives and bundles` — archive/bundle shapes and limits.
- `lat.md/validity-evidence.md#Archive and drift comparison` — archive comparison and verified-evidence rules.

From these documents first, understand how the CLI commands open a run, read-only vs write, print envelopes, emit exit codes and verify integrity, and what a clean round-trip must guarantee.

## 2. Audit objective

Audit the CLI verification/archive surface with a small local run (fixed seed). Do not invoke a live model provider; use a scripted run or an existing run directory. Exercise: `catalog check`, `smoke`, `report`, `leaderboard` (when a season exists), `replay --frames`, `--diff`, `--resume --until-day --strict`, `--probe`, `timeline`, `archive-run`, `export-run`, `import-run`, `verify-run`, `verify-bundle`, `compare-archives` and `play` (help/parse path). Confirm read-only commands never create a database, a tampered artifact fails with the typed code, and export→import preserves the round-trip digest. Confirm exit `1` vs `2` separation.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real file/exit/verify effect, not a stub):

1. **Catalog and smoke** — do `runCatalogCommand` (prints bundle hash, exit 1 on a broken catalog) and `runSmokeCommand` (four phases, its own "not scored" notice) work without a provider?
2. **Report and leaderboard** — does `runReport` rebuild from the stored score (no re-run), and does `runLeaderboard` require a sealed manifest and warn on a small board?
3. **Replay — frames/timeline** — do `runReplayFrames` and `runTimeline` read only saved snapshots/logs and handle a missing/malformed artifact as a command error?
4. **Replay — diff/resume** — does `runReplayDiff` diff two frames, and does `runReplayResume` pick the newest snapshot at or before `--until-day`, resume from the previous frame, compare hashes and honour `--strict`?
5. **Replay — probe** — does `runReplayProbe` require explicit operator authorization and compare the two replay digests?
6. **Archive** — does `runArchiveRun` refuse a running or unscored run and write the state/archive manifests?
7. **Export/import** — do `runExportRun` and `runImportRun` report entries/rootHash plus a `verification` object and `roundTripDigest` with actual verification outcomes?
8. **Verify** — do `runVerifyRun` and `runVerifyBundleCommand` check invariants plus row/state hash and manifest/archive integrity, returning the typed mismatch codes?
9. **Compare** — does `runCompareArchivesCommand` call the production archive comparison (not a test-only dead helper)?
10. **Single-run guard** — does `withSingleRun` resolve one run database and refuse zero or multiple runs, with read-only paths never creating a DB?
11. **Exit codes** — do graph-level rejections exit 1 and argument-shape errors exit 2?
12. **Evidence** — does the round-trip produce observable evidence (round-trip digest equality, strict-replay equality, verify export-and-import), or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether every command is registered in `src/farmbench/cli.ts`, uses the right helper and enforces the stated contract. Specifically verify:

- `src/farmbench/cli.ts` routing for `catalog`, `smoke`, `report`, `leaderboard`, `replay`, `timeline`, `archive-run`, `export-run`, `import-run`, `verify-run`, `verify-bundle`, `compare-archives`, `play`
- `src/farmbench/cli/with-single-run.ts#withSingleRun`, `#resolveRunDbPath`, `#SingleRunError`
- `src/farmbench/cli/commands/catalog.ts#runCatalogCommand`; `#runSmokeCommand` in `smoke.ts`; `#runReport` in `report.ts`; `#runLeaderboard` in `leaderboard.ts`
- `src/farmbench/cli/commands/replay.ts#runReplay`, `#runReplayFrames`, `#runReplayDiff`, `#runReplayResume`, `#runReplayProbe`; `timeline.ts#runTimeline`
- `src/farmbench/cli/commands/export-run.ts#runExportRun`, `#roundTripDigestFor`, `#verificationFor`; `import-run.ts#runImportRun`; `archive-run.ts#runArchiveRun`
- `src/farmbench/cli/commands/verify-run.ts#runVerifyRun`, `verify-bundle.ts#runVerifyBundleCommand`, `compare-archives.ts#runCompareArchivesCommand`
- Confirm read-only commands open the DB read-only and do not create it; confirm `verify-run` calls `assertStateInvariants` before archive/manifest verification.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the CLI command surface, single-run guard and archive/verify round-trip. Do not audit farm mechanics beyond what the CLI surfaces. Do not weaken an integrity check or silently ignore a mismatch; report the gap instead. Expected rejections (bad args, tampered file) are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/cli/cli-verify-and-archive-roundtrip-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the CLI loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a concrete CLI run showing the observed output/exit code.
