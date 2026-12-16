# Stage 6 - Gate call check

## Does the report or release path call `validityReleaseReport`, or bypass it?

**Live callers (source-verified via grep over `src`/`scripts`):**

- `src/farmbench/validity/publish-gate.ts:67` - the `farmbench validity` /
  `farmbench publish` path.
- `scripts/validity-gates.ts:149,682` - the evidence/collection modes.
- `src/farmbench/validity/evidence.ts:422,433` - `validityEvidenceComplete`
  and `missingEvidenceSections`.

**Not a caller:** `src/farmbench/season/reports.ts`. `writeSeasonReport`
receives an already-computed `ValidityReleaseReport` as an optional third
argument and enforces it if provided (reports.ts:605-607); it never computes
one. `buildSeasonLeaderboard`/`buildSeasonReport` likewise never invoke the
gate.

## Consequence

The season report is gated only if its caller chose to gate it. The release
workflow does choose: the `validity:gates --collect` step and `farmbench
publish` run before the report is considered done, and `dist/release.json` is
withheld unless the collection is publishable (release.ts:457-467). But a
standalone `season` run + `season report` can write a report with no validity
at all.

## Nightly

`validityReleaseReport` never sees the nightly artifact in the release sequence, because the nightly gate runs after `validity-publish`
(release.ts:158-182).
