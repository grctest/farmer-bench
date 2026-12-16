# Stage 8 - Evidence and settlement

## Does stale evidence get rejected and a non-harness replacement blocked, or are these advisory?

**Mixed (source-verified).**

- Stale evidence after a rule change: rejected by the release wrapper
  (`blockedBy = 'rule-change-rerun'`), advisory elsewhere. The erratum
  register's own `requiresRerun` never blocks anything.
- Non-harness replacement: blocked by
  `assertReplacementOnlyForHarnessError` (throw) and by
  `replaceHarnessFailedAttempt` (throw), and by V2's outcome check when the
  replacement seed flag is inconsistent - with the caveat that V2 accepts a
  link-back without a same-seed flag (see the rankability audit).
- Adapter drift: blocked only on the V12 path that never runs, and by the
  narrower leaderboard check.

## Settlement

Errata and retention helpers do not post cash or change farm state. Their
consequence is whether evidence is considered fresh and whether a report can be
written, both observable as thrown errors or release steps.

## Retention bound

`indexRetainedEvidence` fingerprints the sorted record list with
`canonicalHash` (retention.ts:44-51), and `discoverRetainedEvidence` refuses
records with no retained bytes - so a replacement cannot silently drop the
original evidence as long as the failed attempt keeps its archive/transcript
path (checked in `assertReplacementOnlyForHarnessError` step 5).
