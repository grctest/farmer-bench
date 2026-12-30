# 07 — Release wiring

Does `scripts/release.ts#runReleaseWorkflow` consult evidence completeness at all?

## Wiring (`source-verified`)

`scripts/release.ts` (`runReleaseWorkflow`, line 198) runs `RELEASE_COMMANDS` in order. The relevant steps:

1. `validity-gates` (`scripts/release.ts:143-159`):
   ```
   bun run validity:gates -- --collect
     --base dist/validity-evidence-input.json
     --calibration-evidence dist/calibration-evidence.json
     --baseline committed
     <releaseSeasonArgs()>
     --out dist/validity-evidence-collection.json
   ```
2. On exit 0, `flattenValidityEvidence` (line 338) copies `collection.evidence` into `dist/validity-evidence.json`.
3. `validity-publish` (`scripts/release.ts:162-172`) runs `farmbench publish --evidence dist/validity-evidence.json --collect-harness`.
4. `runReleaseWorkflow` also checks `validityCollection?.publishable === true` at line 314 and sets `blockedBy = 'release-evidence'`.

So the release **does** consult the collection verdict and completeness: a non-zero step stops the workflow (`blockedBy` = first nonzero step) and the final collection check blocks a non-publishable run.

## Why the complete path cannot pass (`runtime-probed` + `source-verified`)

1. **Missing `--base` artifact.** `dist/validity-evidence-input.json` is the only way to supply V1–V5/V8 to `--collect`. No script or command writes it (`rg` over `src/` and `scripts/` finds only the constant at `scripts/release.ts:14` and its use at line 151), and `lat.md` does not document its schema. With no file, `runCollection` returns `1` at the base read before collecting anything.
2. **`--collect` can never reach `publishable`.** V12 is neither collected nor accepted through `--base`; a strict-profile report requires all 13 gates. Even with a perfectly populated base, the collection exits `1`.
3. **V13 fails on the live tree.** `collectExecutedCoverageEvidence` returns `engineExploitsComplete:false` because `engine_financed_purchase` gets `DUPLICATE_EQUIPMENT` (see stage 3). V13 fails on every run.
4. Consequently `runReleaseWorkflow` stops at the `validity-gates` step and never reaches `validity-publish`, nightly, reference-year, golden or smoke. A release cannot complete end-to-end.

## Profile / `--strict` (`source-verified` + `runtime-probed`)

- The prompt's suspected `--strict` flag is indeed never parsed: `rg -- '--strict' scripts src` finds only the replay CLI. `scripts/validity-gates.ts` exposes no `--profile` or `--strict` option.
- Strictness is enforced anyway: `validityReleaseReport.publishable` already requires `isStrictReleaseProfile(passedIds)` (all 13). The `farmbench publish` CLI defaults `profile` to `'strict'` unless `--profile default` (`src/farmbench/cli.ts:284-289`), and `evaluatePublicationGate` defaults to `'default'` for library callers.
- `strictProfileFailed` in `publish-gate.ts:134` is functionally dead: whenever `report.publishable` is true, `strictGatesSatisfied` is true by construction, and when `report.publishable` is false `allowed` is false regardless. So `'default'` vs `'strict'` produces the same `allowed` value.

## Caller chain for the missing-section report

`scripts/validity-gates.ts:726` (caller) → `src/farmbench/validity/evidence.ts#missingEvidenceSections`: the value goes into the collection artifact and stdout only. It is not what blocks the release; `publishable`/exit code is.

## Verdict

The release wiring *intends* to require completeness and does check the collection exit code, but the required base file has no producer, and V12/V13 guarantee the collection step is permanently red. The `--strict` flag is absent but irrelevant; strictness is baked into `report.publishable`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: blocked end-to-end for environmental reasons that make the completeness gate unsatisfiable.
