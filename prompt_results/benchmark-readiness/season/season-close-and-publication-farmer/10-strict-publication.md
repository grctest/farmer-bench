# 10. Strict publication path

## Contract
`readPublicationSeasonManifest` requires `allowUnsealed: false`, archive verification and a content hash on every attempt (`lat.md/season-workflows.md#Cost and closure reporting`, `lat.md/cli-commands.md#Leaderboard and reports`).

## Evidence
- Code: `src/farmbench/season/manifests.ts#readPublicationSeasonManifest` calls `readSeasonManifest(dataDir, seasonId, { allowUnsealed: false, verifyArchives: true })`, then requires `sealStatus === 'sealed'` and a non-empty `contentHash` on every attempt.
- Code: `readSeasonManifest` verifies each attempt's `attemptContentHash`, the archive manifest/root via `verifyRunArchiveManifest`, and the sorted seal.
- Probe: `readPublication: ok` on a sealed scripted bundle; `manifest.sealStatus: sealed`.

## What works
- Publication requires the seal and archive verification; a legacy unsealed bundle is rejected.
- Live callers: `runPilotReportCli --strict-archives`, `src/farmbench/runner/results.ts` (`exportLeaderboard`) and the leaderboard CLI.

## Gaps
- `readPublicationSeasonManifest` does not require `archiveContentSeal` even when present; an archive whose bytes changed would only be caught if the writer stamped `archiveContentSeal` (which the CLI does not).
- It verifies archive paths but not that every attempt has an archive (a failed manifest with no archive still passes seal if content hash is present).

## Fix
- Require `archiveContentSeal` in the publication path whenever archives exist, and require an archive for every non-excluded attempt (or rely on `assertSeasonCloseable` before publishing).

