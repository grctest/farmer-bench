# Stage 7 - Dominance-seed probe

Question: publish with the default dominanceSeeds=2; does V7's minimum of 4 block it?

## Result: the premise does not reproduce in this source

The default is **4**, not 2, at every entry point:

- `collectSeasonEvidence(attempts, dominanceSeeds = 4)` (`src/farmbench/season/reports.ts:496`) and it throws below 4 (`reports.ts:498-501`).
- `season evidence --dominance-seeds` default 4, minimum 4 (`src/farmbench/season/cli.ts:491`).
- `collectDominanceEvidence(seeds = 4)` (`src/farmbench/validity/exploits.ts:1035`).

And V7 rejects thin evidence: `evaluateDominance` passes only when `strategies >= 4 && seeds >= 4 && !obviousRiskFreeDominant` (`src/farmbench/validity/gates.ts:889-898`). A published evidence file declaring `seeds: 2` would fail V7 and `validityReleaseReport` would return `publishable: false` (`gates.ts:559-566`).

## What is broken

V7 trusts the declared numbers: unlike V6 (`exploitVerifier`), V9 (`verifySecurity`) and V13 (`verifyCoverage`), the V7 branch calls `evaluateDominance(evidence.v7)` with no verifier (`gates.ts:516-520`). A hand-authored evidence file that claims `strategies: 4, seeds: 4, obviousRiskFreeDominant: false` passes V7 without any sweep being run. `collectDominanceEvidence` itself also accepts `seeds >= 1` (`exploits.ts:1039`), so the 4-seed minimum lives only in callers.

## Fix

Add a `verifyDominance` production verifier that recomputes `collectDominanceEvidence(4)` and compares, and enforce `seeds >= 4` inside `collectDominanceEvidence`.

Runtime: not re-probed; no publish attempt was executed.
