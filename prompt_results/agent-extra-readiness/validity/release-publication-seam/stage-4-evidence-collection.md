# Stage 4 - Evidence collection

Question: does collecting season evidence include V1-V9 status and dominance seeds?

## What works

`collectSeasonEvidence` (`src/farmbench/season/reports.ts:489-512`) validates `dominanceSeeds` as a safe integer `>= 4` and throws below that with the V7 minimum message (`reports.ts:498-501`), checks attempt archives (`checkSeasonAttemptArchives`), runs the deterministic exploit suite and a dominance sweep (`reports.ts:505-510`), and aggregates pass/fail through `seasonValidityEvidencePass` (`reports.ts:552-575`) which requires archives pass, a non-empty fully passing exploit suite, zero confirmed score-breaking exploits, `strategies >= 4`, `seeds >= 4` and no obvious risk-free dominant strategy - the same minimums as V7 (`src/farmbench/validity/gates.ts:889-898`).

The separate `validity:gates --collect` path builds a full `ValidityEvidence` through `collectAutomatedValidityEvidence` (`src/farmbench/validity/evidence.ts:409-455`), which fills V6/V7/V9 deterministically (`evidence.ts:448-452`) with `collectDominanceEvidence()` defaulting to four seeds (`src/farmbench/validity/exploits.ts:1035`), and `scripts/validity-gates.ts:355` computes dominance again for its summary.

## What is broken

`collectSeasonEvidence` returns a standalone object; `runSeasonEvidenceCli` prints it as JSON and exits pass/fail (`src/farmbench/season/cli.ts:453-469`) but writes nothing to the season report or to a validity evidence file. It never builds a `ValidityReleaseReport` and never calls `validityReleaseReport`, so V1-V5/V8/V9 status is absent from its output - it covers archives/exploits/dominance only. The agent gets a pass/fail line, not gate evidence it can publish.

## Fix

Have `season evidence` write a `ValidityEvidence` fragment (or a `ValidityReleaseReport`) to an artifact consumed by `writeSeasonReport`/`publish`, and reuse one collector instead of two.

Runtime: not re-probed.
