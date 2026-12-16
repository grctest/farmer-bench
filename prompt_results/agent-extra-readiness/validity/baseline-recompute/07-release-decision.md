# Stage 7 - Release decision

## Trace of the recomputed-baseline release gate

- `scripts/validity-gates.ts#runCollection` (630-650): when `--baseline` is
  present, parse `committed` or a file, then
  `evaluateRecomputedBaselineReleaseGate(parsed)`. A parse/rerun error returns
  1 (645-650).
- The collection output carries `baselineGate` and the script returns 1 if
  `!baselineGate.pass` (705-706), independent of `publishable`.
- `scripts/release.ts#RELEASE_COMMANDS` passes `--baseline committed` in the
  validity step, and `runReleaseWorkflow` stops on its exit code.
- `scripts/validity-gates.ts#runSelfCheck` with `--baseline committed` also
  includes `baselineGate?.pass` in `pass` (404-427).

## Does it fail closed on an unverified claim?

**Yes on the release path.** A mismatched supplied NAV/hash blocks the release
step. A caller-supplied `recomputeSurvivalistNav` is not used by any release
caller, so it cannot weaken the release.

## Gap

`farmbench publish` (`src/farmbench/cli.ts:275-306` →
`publish-gate.ts#evaluatePublicationGate`) never invokes the baseline gate. An
agent that publishes through the tool surface gets no baseline regression check,
even though the release wrapper does.
