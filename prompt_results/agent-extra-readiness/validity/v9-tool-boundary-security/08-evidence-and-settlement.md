# 08 · Evidence and settlement: self-check, collect, publish, release

## What the docs say

`lat.md/validity.md#Publication and validity` (line 75):
`scripts/release.ts#RELEASE_COMMANDS` runs validity gates before golden and
stops on failure, and `scripts/validity-gates.ts#runSelfCheck` includes
`release.publishable` in its pass decision.
`lat.md/scripts-and-tooling.md#Catalog and methodology` (line 53): the validity
CLI "fails closed on any missing evidence section".

## The three evidence paths

### `--self-check` (`scripts/validity-gates.ts:335-431`)

- Collects V6/V7/V9/V13 evidence and runs harnesses
  (`metamorphic`, `exploits`, `frontierExploits`, `dominance`, `performance`,
  `performanceProfile`, `rulesetParity`).
- The V9 secret scan uses `secretScanInputFromArgs(options.args)` - so
  `--secret`/`--public-payload` *are* honoured here (`validity-gates.ts:370-380`).
- The production verifier is created with `productionInputFromArgs([])`
  (`validity-gates.ts:391-394`), i.e. it ignores even `--season-seed` supplied
  to the command.
- `release = validityReleaseReport(evidence, production.verifiers)` and
  `pass = harnessPass && release.publishable && verifiersSatisfied && baseline`.
- **`release.publishable` is always false**: the evidence contains no V1-V5 or
  V8 section (`buildValidityEvidence` omits absent inputs,
  `src/farmbench/validity/evidence.ts:116-184`), and every missing gate fails.
  So `--self-check` always exits 1, no matter how healthy the harnesses are
  (M-1).

### `--collect` (`validity-gates.ts:588-709`)

- Builds V6/V7/V9 from deterministic harnesses plus optional `--base`,
  archives and calibration evidence.
- `production = createProductionVerifiers(productionInputFromArgs(args))`
  without `collectHarnessEvidence` (`validity-gates.ts:681-683`), so
  `verifyNightly` is *defined* but returns `null`. `evaluateValidityGates`
  then emits a synthetic failing V11 (`gates.ts:485-500,587-589`).
- `--base` normalization accepts only v1-v10 sections and a fixed key list
  (`validity-gates.ts:435-509`); `nightly`/`disclosure`/`v13` cannot be supplied.
- **Consequence**: `report.publishable` is always false, so `publishable`
  (`validity-gates.ts:686-687`) is always false and the command always exits 1
  (H-5). This is independent of V9.

### `publish` (`src/farmbench/validity/publish-gate.ts:63-149`)

- `evidenceFromInput` always adds `v10` (`publish-gate.ts:172-183`); without
  `--board`, `rankedAttemptCount` is 0 and the V10 verifier returns `null`, so
  V10 fails (`gates.ts:625-642`).
- The CLI passes the `strict` profile by default (`src/farmbench/cli.ts:275-285`),
  and strict requires all 13 gate ids including V12
  (`gates.ts:340-354, 94-97`). No release step supplies V12 evidence, so the
  publish step cannot pass either.
- `--collect-harness` does recompute the nightly evidence for V11, but V10 and
  V12 still block.

## The release workflow (`scripts/release.ts:118-191`)

Order: metadata, security, types, lint, helper-callers, architecture, catalog,
calibration-report, **validity-gates --collect**, **validity-publish**,
nightly-gate, reference-check, golden, cli-help, smoke.

`runReleaseWorkflow` stops at the first nonzero step
(`scripts/release.ts:290-302`) and also marks the release blocked when the
collection artifact is not `publishable` (`release.ts:304-313`). Since the
collection step can never exit 0 (H-5), the release never reaches the publish
step; since the publish step can never pass V10/V12 either, the whole chain is
a dead end. `flattenValidityEvidence` (`release.ts:334-351`) copies
`collection.evidence` to `dist/validity-evidence.json` for the publish step, but
only if the collection step succeeded.

The input `dist/validity-evidence-input.json` (`release.ts:17`) has no producer
in the repository: no script writes it (`rg` finds only the read in
`release.ts`). An operator must hand-craft it, and it is also the file that can
carry a stub `security` section (see 04-secret-scan.md).

## What the agent sees

- `--self-check` JSON: `capabilities.declaredToolsOnly`, `forbiddenCapabilities`,
  `exposedSecrets`, `pass`, plus `release.results` including V9's evidence
  string. With defaults it reads
  `declaredToolsOnly=true; forbidden=none; secrets=none; verified=true (verifier present)` -
  a pass sourced from an empty scan. The `capabilities` object drops the
  boundary's `undeclared`/`missing` lists (the type has no such fields) and the
  advisory report fields (`validity-gates.ts:381-390`).
- `--collect` JSON: `report.results[V9]`, `verifierResults.security`,
  `missing` (which will include V11), `publishable: false`.
- Dashboard run detail: `security.boundary` (always clean),
  `commitmentRecorded`, `gateState: 'not-evaluated'` with the explanation that
  no release report is stored (`src/_elysia/app/src/routes/runs.ts:188-194`).

## Settlement of the stub probe

A stub V9 record with `declaredToolsOnly: true` and a real secret in a public
payload is **accepted** on the release paths because:

1. the secret is never supplied to the scan (H-1),
2. the boundary recomputation is tautological (H-2),
3. the gate only requires both reports to be clean (H-3).

The gate would reject the same stub if the operator passed both the credential
value and the payload on argv to `farmbench publish` - which is the only path
that forwards them to the verifier - or if the recomputation were dirty for
another reason.

## Fixes

- Make `--collect` able to carry nightly evidence (accept `nightly`/`v11` in
  `normalizeEvidenceBase`, or pass `collectHarnessEvidence: true` when the
  release opts in), so V11 is not structurally failing.
- Make `--self-check` evaluate only the gates it can produce, or report
  `harnessPass` separately from `release.publishable` and exit 0 on harness
  success; today its documented purpose ("runs reproducible harnesses") is
  buried under an always-failing release report.
- Produce `dist/validity-evidence-input.json` in CI from a real season (as the
  release workflow already expects) and commit or generate it.
- Wire a disclosure producer and a `--board` into the publish step, or document
  that publish is an operator-only gate and remove it from `RELEASE_COMMANDS`.
- Forward `--secret`/`--public-payload` from `scripts/validity-gates.ts` into
  the production verifier (see 04).
