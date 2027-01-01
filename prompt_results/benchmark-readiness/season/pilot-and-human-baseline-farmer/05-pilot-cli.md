# 5. Pilot CLI

## Contract
`pilot-report --strict-archives` requires an unsealed-free manifest with verified archives and content hashes (`lat.md/cli-commands.md#Leaderboard and reports`).

## Evidence
- Code: `src/farmbench/season/cli.ts#runPilotReportCli` (line ~478); `--strict-archives` switches `readSeasonManifest(dataDir, seasonId, { verifyArchives: false })` to `readPublicationSeasonManifest(dataDir, seasonId)` (line ~495), which requires `allowUnsealed: false`, `verifyArchives: true` and a content hash on every attempt.
- Code: `--capability-evidence` is an optional JSON map keyed by run id; `--price-cents-per-token` feeds cost projection.
- Route: `runSeasonCli` handles `pilot-report` at line ~148.

## What works
- The strict flag selects the publication manifest reader; non-strict reads without archive re-verification (documented).
- An explicit `--manifest` bundle uses the same `readManifestBundle` path either way.

## Gaps
- Without `--strict-archives`, archives are not verified; the docs note this but a default operator run sees "ok" for unverified archives.
- `runPilotReportCli` was not executed end-to-end here because it requires a season manifest on disk; the reader path is verified in the season-close report's strict-publication probe.

## Fix
- Consider defaulting `pilot-report` to the publication reader and adding `--no-verify-archives` for diagnostics.

