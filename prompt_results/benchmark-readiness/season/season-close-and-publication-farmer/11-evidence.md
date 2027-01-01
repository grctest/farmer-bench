# 11. Evidence

## Exercise (fixed-seed scripted season; no live provider)
```
leaderboard.entries: [{"model":"alpha","rank":1},{"model":"beta","rank":1}]
report.policy: passive_completed
report.leastLoss: {"attempts":2,"minimumRankedSamples":5,"smallSample":true,"bestLossCents":28196,"worstLossCents":28196,"medianLossCents":28196}
report.costs: [{"model":"alpha","cost":null},{"model":"beta","cost":null}]
costBad: threw: token price must be finite and non-negative
close.unreplaced: threw: Harness failure audit-season:alpha:s1:1 requires a started or fin...
replace.count: 3
replace.sameSeed: true
close.replaced: 1
writeReport.ok: ok
writeReport.noAttempts: threw: writeSeasonReport requires the season attempts to valid...
seal.withReader: 2a28cb8febca
manifest.sealStatus: sealed
readPublication: ok
```
Read-only CLI on a completed fixture run: `archive-run` exit 0 (2 entries, rootHash); `verify-run` exit 0 (`archiveVerified: true`); tampered extra file → `verify-run` exit 1 `Run archive or state manifest verification failed.`; `export-run` → `verification.roundTripDigest: dfa3c4...`; `import-run` produced the identical `roundTripDigest`, `verify-run` exit 0.

## What works
- Closure and publication gates reject bad artifacts (unreplaced harness failure, non-finite price, missing attempts, missing run directory, tampered archive).
- A fixed-seed season yields a sealed, reproducible manifest with auditable reports.

## Gaps
- The production repair path does not stamp `archiveContentSeal`; the seal test above used an explicit content reader.

## Fix
- See `findings-and-fixes.md` F3.

