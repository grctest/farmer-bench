# Stage 7 - Release wiring

`scripts/release.ts#RELEASE_COMMANDS` (`:118-191`) does include a real nightly step - it is not merely checking that a script exists:

```
{ name: 'nightly-gate', command: ['bun','run','validity:gates','--','--nightly','--require-minimums','--out', NIGHTLY_REPORT_ARTIFACT] }   // release.ts:171-183
```

`runReleaseWorkflow` executes the list in order and stops at the first nonzero exit (`:291-302`), recording `blockedBy`. So *if reached and blocked*, the nightly step does abort the workflow. The problems are reachability and what happens to the artifact.

## What the loop expects

Prompt stage 7: does `runReleaseWorkflow` actually run the nightly gate? And does a blocked nightly artifact abort the release?

## What works

- The step exists, passes `--require-minimums`, and writes `dist/nightly-report.json`.
- The loop's abort semantics are correct: any nonzero step exit sets `blockedBy` and stops later steps.
- `validity-publish` runs with `--collect-harness` (`release.ts:158-170`), so the publication gate itself recomputes the nightly and V11 can refuse publication *there* - before the dedicated nightly step.

## What is broken or missing

### F-01 (Critical) - the release can never reach `nightly-gate`

Caller chain:

`scripts/release.ts#RELEASE_COMMANDS` (validity-gates step, `:140-157`)
→ `scripts/validity-gates.ts#runCollection` (`:588-709`)
→ `createProductionVerifiers(productionInputFromArgs(args))` (`validity-gates.ts:681-683`)
→ `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (`:95-172`): `collectHarnessEvidence` is unset, so `collectHarness = false` (`:125`); `verifyNightly: () => nightly` returns `null` (`:131-136, 151`) and `verifyExecutedCoverage: () => executedCoverage` returns `null` (`:126-130, 152`)
→ `validityReleaseReport(evidence, production.verifiers)` (`validity-gates.ts:684`)
→ `src/farmbench/validity/gates.ts#evaluateValidityGates` (`:478-603`): with a verifier present but returning null, V11 is force-emitted as `{blocked: true, baselinePass: false, examples: 0, driverSamples: 0}` (`:483-500, 587-589`), and `evaluateNightly` can never pass because `verified` requires `recomputed !== null` (`:644-668`); V13 likewise fails because `evaluateCoverage` requires a non-null executed-coverage result (`:1098-1129`)
→ `report.publishable` is false (`:609-618`)
→ `publishable = report.publishable && verifiersSatisfied && performanceParity.pass` is false (`validity-gates.ts:686-687`) and the step returns 1 (`:708`)
→ `runReleaseWorkflow` stops with `blockedBy: 'validity-gates'` before `validity-publish` and `nightly-gate`.

There is no CLI flag on `--collect` that enables harness collection, and `--base` evidence cannot rescue it: even if a `nightly` section is supplied, the verifier still returns null and V11 fails on `verified`. So the nightly step in the release workflow is unreachable on every invocation.

**Fix:** add `--collect-harness` to `runCollection` (passing `collectHarnessEvidence` into `createProductionVerifiers`) and to the release `validity-gates` command, or have `runCollection` consume the persisted `dist/nightly-report.json` through a verifier that reads it. Better still, run the nightly once at the start of the release, persist the artifact, and let V11 verify against that artifact rather than recomputing it in three places.

### F-04 (High) - the publish step is a second unconditional blocker

Caller chain:

`RELEASE_COMMANDS` validity-publish (`release.ts:158-170`)
→ `src/farmbench/cli.ts` `publish` branch (`:275-314`, profile defaults to `strict` at `:280`)
→ `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`:63-149`)
→ `evidenceFromInput` always emits V10 (`:171-183`)
→ `evaluateRankedSample` (`gates.ts:625-642`) fails below `MIN_RANKED_ATTEMPTS` = 5 (`src/farmbench/runner/rankability.ts:9, 100-101`) and requires the recomputed count to match; the verifier is `() => rankedAttemptCount ?? null`, and `rankedAttemptCount` comes only from `--board` (`publish-gate.ts:78, 87-90, 186-191`). The release command passes no `--board`, so V10 always fails with 0.

Additionally, the strict profile (`publish-gate.ts:94-102`, `gates.ts:340-361`) requires V12 to be present and passing, but the flattened evidence produced by `--collect` cannot carry a disclosure section: `normalizeEvidenceBase` accepts only sections `v1`-`v10` (`validity-gates.ts:435-479`, `:460-471`). So V12 is absent even if the nightly issue were fixed.

**Fix:** pass `--board <board.json>` in the release publish command (or make V10 default-profile-only for dry runs), and carry V12 disclosure evidence through the collection input (or add `--disclosure-evidence` to the publish command).

### F-05 (Medium) - `dist/release.json`'s nightly entry is advisory, stale-able and in practice never written

`writeReleaseJson` (`release.ts:453-527`) returns early unless `dist/validity-evidence-collection.json` says `publishable: true` (`:458-468`) - which F-01 prevents - so no `dist/release.json` is produced at all on the current code. Even when reached:

- The nightly block is `{blocked, reportHash}` only (`:511-518`), read from `dist/nightly-report.json` (`:469`) with no freshness binding (mtime, hash of inputs, or run id). A leftover artifact from an earlier run would be reported as if current.
- It is inert metadata: nothing in `release.json`'s `ok`, `blockedBy` or `lastSuccessfulRelease` logic consults it.
- The `checks` list (`:489-492`) would contain `nightly-gate` only if that step actually ran - which it cannot (F-01) - so the agent never sees the nightly gate as a blocking entry in the release result.
- No route or UI serves `release.json`; grep finds no consumer outside `scripts/release.ts` (the dashboard's V11 row in `release-evidence.ts:98-104` explicitly says so).

**Fix:** make the nightly entry part of the release decision (compare its artifact to the committed baseline and fail `ok` on mismatch), record `seedSetHash`, sample counts and failure groups, bind the artifact to the current release run, and serve the result so it is observable.

## Note on ordering

The dedicated `nightly-gate` step runs *after* `validity-publish`. Because `validity-publish` recomputes the nightly itself (F-01 fix path), a nightly regression can still refuse publication there; but the artifact written by the later step is not the one that gated publication. If the intent is "artifact reviewed, then release", the nightly should run first and publish should consume the same artifact.
