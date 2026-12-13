# Stage 6 - Gate call check

Question: does the report or release path actually call the validity release report, or bypass it?

## Caller census

`validityReleaseReport` (`src/farmbench/validity/gates.ts:559-566`) is called from:

- `src/farmbench/validity/publish-gate.ts:66` - the `publish`/`validity` command (`src/farmbench/cli.ts:276`).
- `src/farmbench/validity/evidence.ts:379` (`validityEvidenceComplete`) and `:390` (`missingEvidenceSections`).
- `scripts/validity-gates.ts:144`, `:379`, `:665` - the release workflow's validity step.

It is **not** called from `src/farmbench/season/reports.ts` or `src/farmbench/season/cli.ts`. The season report path bypasses it; the release workflow (stage 2) calls it through a separate command over a separate evidence file.

## What works

`evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:47-92`) requires `report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed`, and `validityEvidenceComplete` (`evidence.ts:374-383`) requires all mandatory gate ids when `requireAllGates` is the default `true`. `MANDATORY_GATE_IDS` includes V1-V9 and V13 (`gates.ts:287-298`).

## What is broken

The report seam and the publication seam are two disconnected pipelines. A season report can be written and its leaderboard persisted with no call to `validityReleaseReport`; publication of the *evidence file* is gated, publication of the *season report* is not. The prompt's lens ("a season report cannot be published without V1-V9") is only satisfied for the evidence-file path.

## Fix

Wire `validityReleaseReport` into the season report write (compute it from the season's own evidence), so both paths share one gate.

Runtime: not re-probed.
