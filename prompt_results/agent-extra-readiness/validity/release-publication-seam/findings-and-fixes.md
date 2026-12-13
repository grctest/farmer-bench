# Findings and fixes - release publication seam

Verdict: **Fail** (lens: a season report cannot be published without V1-V9 and with thin dominance evidence). Source-only audit; runtime not re-probed.

## High

### H-1 The season report write is not gated by V1-V9 in the production path

- Evidence: `writeSeasonReport` checks validity only when present (`src/farmbench/season/reports.ts:597-603`); the sole production caller passes `undefined` (`src/farmbench/season/cli.ts:313`) and builds the report without `validity` (`cli.ts:281-288`). The report schema supports it (`reports.ts:368`) but no caller supplies it. `validityReleaseReport` has no caller in `season/reports.ts` or `season/cli.ts`; its callers are `src/farmbench/validity/publish-gate.ts:66`, `src/farmbench/validity/evidence.ts:379,390` and `scripts/validity-gates.ts:144,379,665`.
- Impact: a 365-day season writes `report.json` and persists its leaderboard with V1-V9 failing or absent.
- Fix: make the release argument mandatory in `writeSeasonReport` for published reports, and compute it in `runSeasonCli` from the season's own evidence.

### H-2 V7 dominance is unverified at the publication gate

- Evidence: `evaluateDominance(evidence.v7)` (`src/farmbench/validity/gates.ts:889-898`) is called without a verifier (`gates.ts:516-520`), unlike V6/V9/V13. A declared `{strategies: 4, seeds: 4, obviousRiskFreeDominant: false}` passes. `collectDominanceEvidence` accepts `seeds >= 1` (`src/farmbench/validity/exploits.ts:1039`), so the minimum lives only in callers.
- Fix: add a production `verifyDominance` that recomputes `collectDominanceEvidence(4)` and compares; require `seeds >= 4` in the collector.

## Medium

### M-1 `season evidence` output is disconnected from the report and from gate evidence

- Evidence: `runSeasonEvidenceCli` prints JSON and returns pass/fail (`src/farmbench/season/cli.ts:453-469`); `collectSeasonEvidence` (`src/farmbench/season/reports.ts:489-512`) covers archives/exploits/dominance only and never builds a `ValidityReleaseReport`. A parallel collector exists in `scripts/validity-gates.ts:355-400`.
- Fix: persist the evidence (or a release report) as an artifact consumed by the report write and `publish`, and consolidate the two collectors.

## Low

### L-1 Dominance minimum is enforced at three call sites instead of one

- Evidence: `src/farmbench/season/reports.ts:498`, `src/farmbench/season/cli.ts:491`, `src/farmbench/validity/gates.ts:894`; the underlying collector accepts 1 (`src/farmbench/validity/exploits.ts:1039`).
- Fix: enforce the V7 minimum inside `collectDominanceEvidence` and drop the duplicated checks.

## Info

### I-1 The suspected `dominanceSeeds=2` default does not reproduce

Current source defaults to 4 at `src/farmbench/season/reports.ts:496`, `src/farmbench/season/cli.ts:491` and `src/farmbench/validity/exploits.ts:1035`, matching V7's `seeds >= 4` (`src/farmbench/validity/gates.ts:894-896`). The real V7 weakness is the missing verifier (H-2), not a thin default.
