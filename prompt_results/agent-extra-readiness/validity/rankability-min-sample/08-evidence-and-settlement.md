# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that ranking rules are enforced?

**What works [S/R].** Exclusion and small-sample state are observable in the artifacts: `LeaderboardEntrySchema` (`src/farmbench/runner/results.ts:326-351`) carries `smallSample` and `minimumRankedSamples`, and `validateLeaderboard:1101-1203` re-checks summary consistency, ordering and tie ranks. Runtime probes confirmed both annotations and the V10 evidence string. `writeLeaderboard:1240-1275` atomically writes the board after `assertPublicArtifactDisclosesNoSeed`, so a published board is a durable artifact.

**What is broken [S/R].** The evidence chain breaks at three points: (1) `collectSeasonEvidence` (`src/farmbench/season/reports.ts:268-289`) is called only by tests — no production caller writes its `SeasonValidityEvidence`; (2) `SeasonReport` (`reports.ts:48-63`) carries no validity-gate status, only leaderboards, costs and totals, so `writeSeasonReport:292-299` records no evidence that V1–V10 were evaluated; (3) automated gate paths omit V10 (stage 7). The nightly probe (`validity:gates --nightly --master-seed 1`, exit 0, 20,000 examples) exercises exploit/metamorphic invariants but says nothing about ranked sample size.

**Fix.** Include a `validity` section in `SeasonReport` from `validityReleaseReport`, have `writeSeasonReport` refuse to write a report whose ranked board is small, and wire `collectSeasonEvidence` into the season CLI.
