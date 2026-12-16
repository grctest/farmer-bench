# Stage 7 - Release wiring

## Does `runReleaseWorkflow` consult evidence completeness?

**Only through the exit code of the collection step (source-verified).**

- The validity step runs `validity:gates --collect ...`; its exit code is 1
  unless `publishable` (report + verifiers + performance parity).
- `runCollection` does **not** call `validityEvidenceComplete`; it does not
  enforce V10-V12 presence.
- `runReleaseWorkflow` records `blockedBy = 'validity-gates'` on a nonzero exit
  (release.ts:290-301) and `writeReleaseJson` refuses unless the collection
  artifact is `publishable` (457-467).
- The next step, `farmbench publish --evidence dist/validity-evidence.json`,
  does call `validityEvidenceComplete` (publish-gate.ts:69) and adds V10 with
  a count of 0 unless the evidence carries v10 or `--board` is passed -
  neither is done in `RELEASE_COMMANDS`. So the publish step would refuse a
  collection that the previous step declared publishable.

## Net effect

The release is blocked by the stricter publish step, not by the collection's
completeness notion. That is fail-closed overall, but the two verdicts can
disagree in the artifact (`collection.publishable: true` next to
`validity-publish` failure).

## `--strict`

`evaluatePublicationGate(args, env, profile)` supports a strict profile, but
`src/farmbench/cli.ts:278` calls it with two arguments only, and
`scripts/validity-gates.ts` has no `--strict` parsing. Strict is unreachable
from every shipped CLI.
