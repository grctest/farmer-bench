# Stage 5 - Report write

Question: does writing the report record the gates and evidence, or just emit prose?

## What works

`writeSeasonReport` (`src/farmbench/season/reports.ts:587-630`) does more than write:
- it validates replacement evidence when attempts are supplied (`reports.ts:593-595`);
- it refuses to write when a *stored* validity is non-publishable (`reports.ts:597-599`) or when a supplied release override is non-publishable (`reports.ts:601-603`);
- it refuses a stored/release gate-id mismatch (`reports.ts:604-616`);
- it re-checks catalog provenance against the live registers (`reports.ts:618-623`);
- it applies `assertPublicArtifactDisclosesNoSeed` before the atomic write (`reports.ts:625-629`).

## What is broken

All those gates are conditional on validity being present. `const validity = release ?? report.validity` (`reports.ts:618`) is `undefined` in the only production call site - `runSeasonCli` passes `undefined` as the release argument (`src/farmbench/season/cli.ts:313`) and builds the report without `validity` (`cli.ts:281-288`). The artifact is then written with no `validity` key at all and the leaderboard is persisted (`cli.ts:315-317`). The write is therefore ungated for V1-V9 in practice.

## Fix

Make the `release` argument mandatory for any report written with `publication: true` (or always), and have the season CLI obtain it from the evidence collector. Keep the existing fail-closed checks.

Runtime: not re-probed.
