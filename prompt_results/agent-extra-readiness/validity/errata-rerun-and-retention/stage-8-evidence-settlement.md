# Stage 8 - Evidence and settlement

Question: does stale evidence get rejected and a non-harness replacement blocked, or are these advisory?

## Assessment

Mixed, leaning live.

- **Non-harness replacement**: blocked. `replaceHarnessFailedAttempt` rejects it (`src/farmbench/season/manager.ts:286-292`) and `writeSeasonReport` re-validates the chain (`src/farmbench/season/reports.ts:593-595`, `:637-676`). Observations in the season report name replacement status (`reports.ts:401-427`).
- **Stale evidence after a rule change**: blocked only in `runReleaseWorkflow` (`scripts/release.ts:254-288`). The `publish` command and the season report accept it. The errata register's `requiresRerun` reaches only advisory evidence (`src/farmbench/validity/errata.ts:128-143`).
- **Adapter drift**: `detectAdapterDrift` is reachable only through V12 (`src/farmbench/validity/disclosure.ts:191`), which no release command collects.

So the retention half is observable and enforced; the rerun half is enforced at one seam and advisory elsewhere.

## Fix

Share one rerun/errata decision between `runReleaseWorkflow` and `evaluatePublicationGate`, and surface errata annotations on the leaderboard.

Runtime: not re-probed.
