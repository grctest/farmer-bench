# Stage 7 - Release wiring

**Question:** does `scripts/release.ts#runReleaseWorkflow` consult evidence completeness at
all?

## What the docs promise

`lat.md/validity.md` § *Publication and validity*: `RELEASE_COMMANDS` runs validity gates
before golden and stops on failure. `lat.md/scripts-and-tooling` § *Catalog and
methodology*: the workflow runs `validity:gates --collect` over operator-supplied external
evidence, then `farmbench publish --evidence`, then the nightly gate, reference-year drift,
goldens, CLI help and smoke; a publishable `dist/release.json` records the validity results.

## What the code actually does

`scripts/release.ts#RELEASE_COMMANDS` (release.ts:118-191) in order:

1. `release-metadata`, `security`, `types`, `lint`, `helper-callers`, `architecture`,
   `catalog`;
2. `calibration-report --evidence-out dist/calibration-evidence.json` (release.ts:129-139);
3. `validity-gates --collect --base dist/validity-evidence-input.json
   --calibration-evidence ... --baseline committed --out dist/validity-evidence-collection.json`
   (release.ts:140-157);
4. `farmbench publish --evidence dist/validity-evidence.json --collect-harness`
   (release.ts:158-170);
5. nightly gate, reference check, goldens, CLI help, smoke.

`runReleaseWorkflow` (release.ts:194-332) stops at the first nonzero step and records
`blockedBy` (release.ts:291-302). After all steps it additionally requires the collection
artifact's `publishable === true` (release.ts:304-313). `flattenValidityEvidence`
(release.ts:334-351) copies `collection.evidence` to `dist/validity-evidence.json` only
after the collection step succeeds. `writeReleaseJson` (release.ts:453-527) refuses to
write `dist/release.json` unless the collection is publishable.

## Does it consult evidence completeness?

Yes, but indirectly and inconsistently:

- the collection step's exit code is derived from `runCollection`'s `publishable`
  (validity-gates.ts:686-708), which is a **re-derived** policy that never calls
  `validityEvidenceComplete` or the strict profile (H1);
- the publish step, *if reached*, calls `evaluatePublicationGate` with the strict profile
  (cli.ts:275-286), which is the real completeness check;
- the final check reads only the collection's `publishable` field, never `missing`
  (release.ts:304-313).

## What works

- A nonzero collection step blocks the release and names the step.
- The final check refuses a non-publishable collection even when all commands exit 0.
- `release-check.ts` pins the ordering "validity with --baseline before golden"
  (release-check.ts:84-99).

## What is broken or missing for an AI agent

- **L4 (Low, but it hides everything else):** the calibration step comes first and
  `runCalibrationReport` returns 1 whenever `release.ok` is false
  (calibration-report.ts:1442-1447). `lat.md/validity.md` documents three open acceptance
  blockers, so on the current tree the release stops before the evidence step ever runs.
- **C3 (Critical):** even past calibration, `--base dist/validity-evidence-input.json` has
  no producer (release.ts:17 is the only reference); `runCollection` returns 1 when the
  file is missing (validity-gates.ts:594-610). The closest existing producer is
  `farmbench season evidence` (`src/farmbench/season/cli.ts#runSeasonEvidenceCli`,
  cli.ts:433-481 → `src/farmbench/season/reports.ts#collectSeasonEvidence`, reports.ts:
  504-527), but its output is `{kind: 'season_evidence', evidence: {archives, exploits,
  dominance, pass}}`: the `pass` key is rejected by `normalizeEvidenceBase`
  (validity-gates.ts:472-479), `archives` is a `SeasonArchiveCheck` object rather than the
  `v3.archives` array, and the command writes to stdout only (no `--out`). It is a
  near-producer that does not fit the consumer.
- **C1/C2 (Critical):** even with a base, `--collect` always fails V6 and V13
  (see `03-automated-collection.md`), so `dist/validity-evidence.json` is never written by
  `flattenValidityEvidence` and the publish step would fail on a missing evidence file.
- **C4 (Critical):** even with collection green, `farmbench publish` runs strict with no
  `--board` (V10 fails) and no disclosure evidence (V12 absent), and V8's open blockers
  fail it. The publish step cannot pass.
- **H1 (High):** two completeness policies (collection vs publication) can disagree, and
  the release's final check trusts the weaker one.
- **M8 (Medium):** when blocked, `dist/release.json` is not written (release.ts:458-468), so the
  blocked gate ids are not persisted; `release-manifest.json` has no
  `lastSuccessfulRelease`, confirming the workflow has never completed in this checkout.

## Fixes

- Produce `dist/validity-evidence-input.json` (or default `--base` to `{}`) and preflight it.
- Fix C1/C2 so `--collect` can pass, then fix the publish inputs (board, disclosure).
- Make `runCollection` use the same completeness function and profile as
  `evaluatePublicationGate`.
- Write a blocked release artifact instead of suppressing it.
- Consider `--report-only` for the calibration step (or a separate evidence dry-run) so
  the validity wiring is observable while calibration blockers are open.

## Verdict

The release *consults* completeness, but only through a weaker re-derived boolean, and the
chain cannot reach or pass the real publication gate. The release path is a dead end in
this tree.
