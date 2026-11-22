# Stage 7 — Publication wiring

## `scripts/validity-gates.ts#runCollection`

`runCollection` (`scripts/validity-gates.ts:218-310`) assembles evidence from `--base`, `--archive`, `--calibration-evidence` and `--baseline`, adds exploit/dominance/security sections, calls `validityReleaseReport` and returns `report.publishable ? 0 : 1`. It imports no errata, retention or bundles module. `ValidityEvidence` itself (`validity/gates.ts:148-161`) has only `v1`…`v9`.

`bun run validity:gates -- --collect` was executed: exit 1 with `missing: ['V1','V2','V3','V4','V5','V8']` (the collector cannot fill those sections without supplied artifacts), `publishable:false`, and **zero** evidence keys matching `errat|drift|rerun|replace`. The collector fails closed for unrelated evidence gaps but has no concept of a rule change or a bad replacement.

The direct CLI publication attempt (`bun run validity:gates -- probes/evidence-rules-v2.json`) already showed **exit 0 / publishable true** with changed `rulesHash`, `scoringHash` and an `errata` entry demanding a rerun.

## `scripts/release.ts#runReleaseWorkflow`

`runReleaseWorkflow` (`scripts/release.ts:44-82`) iterates `RELEASE_COMMANDS` and stops at the first nonzero exit. `probe-release.ts` printed the live 9-step list:

```
release-metadata, security, types, lint, architecture, catalog, golden, cli-help, smoke
```

`releaseHasValidityGate: false`, `releaseCommandMentionsPolicy: false`, `releaseStepCount: 9`. No step runs `validity:gates`, no step inspects errata, drift, rerun or replacement, and the workflow writes `dist/release.json` with only version/revision/lockfile/check names. Nothing withholds an artifact because stale evidence survived a rule change or a bad replacement.

Verdict: **Broken.** Neither publication gate nor release workflow can refuse stale evidence. Fix: add a `validity-gates` step to `RELEASE_COMMANDS` before `smoke` (with `--collect` and the current rules/scoring hashes), wire `runCollection` to `requiresRerunForRuleChange`/`detectAdapterDrift`/`assertReplacementOnlyForHarnessError`, and make `runReleaseWorkflow` fail when that step fails. See F1, F2, F6, F7.
