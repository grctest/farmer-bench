# Stage 7 - Release decision

## Contract (docs)

`lat.md/validity.md#Publication and validity` (lines 73-77) says release decisions require
independently verified evidence rather than self-attested values, and that `scripts/release.ts`
runs validity gates before golden and stops on failure. `lat.md/validity-evidence#Baselines`
(line 11) says the baseline gate blocks release on regression.

## Traced call chain

### 1. `validity:gates --collect` (release step)

`scripts/release.ts#RELEASE_COMMANDS` (lines 140-157) runs
`validity:gates -- --collect ... --baseline committed`. `scripts/release-check.ts` (lines 84-99)
even asserts that the validity step precedes golden and includes `--baseline`.

`scripts/validity-gates.ts#runCollection` (lines 632-653) resolves `committed` to
`COMMITTED_BASELINE_GATE_INPUT` and calls `evaluateRecomputedBaselineReleaseGate(parsed)` (line
646; default 365 days). A parse/rerun error returns 1 (lines 647-652).

The verdict fields disagree with the exit code:

- `publishable` is computed **without** `baselineGate`:
  `report.publishable && verifiersSatisfied && performanceParity.pass` (lines 686-687);
- `baselineGate` is only added to the output object (line 700);
- the exit code is 1 when `baselineGate.pass` is false (line 707), independent of `publishable`.

`scripts/release.ts#runReleaseWorkflow` stops on the first nonzero step (lines 291-303), so in the
release wrapper the baseline does fail closed via the exit code. **H2** is that this is a side
condition, not part of the decision: `scripts/release.ts#writeReleaseJson` (lines 460-527)
considers only `collection['publishable'] === true` before writing `dist/release.json`, while it
copies `collection['baselineGate']` into the payload later (lines 507-509). A collection artifact
with `publishable: true` and `baselineGate.pass: false` is therefore writable whenever the rest of
the evidence passes - **M5**.

### 2. `farmbench publish` (next release step)

`scripts/release.ts#flattenValidityEvidence` (lines 334-351) writes only
`collection['evidence']` to `dist/validity-evidence.json`; `baselineGate` is dropped.
`src/farmbench/cli.ts#runCli` (lines 275-314) routes `publish` to
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 63-149). That function has
no baseline input, `PublicationGateResult` (lines 37-52) has no baseline field, and the CLI help
(lines 47-48) documents no `--baseline` flag. Passing `--baseline committed` to `publish` is
silently ignored. A baseline regression therefore cannot block `farmbench publish`, only the
wrapper script's earlier step.

### 3. `--self-check`

`scripts/validity-gates.ts#runSelfCheck` (lines 335-431) includes `(baselineGate?.pass ?? true)`
in `pass` (line 429), and `main` returns `selfCheck.pass ? 0 : 1` (line 115). This path is only
active when `argumentValue(args, '--baseline') === 'committed'` (line 111): **M3**, any other
value - including a valid baselines JSON path that the `--collect` path accepts - is silently
ignored and the self-check can report pass without the baseline gate.

### 4. The committed input

Even with perfect wiring, `COMMITTED_BASELINE_GATE_INPUT` cannot pass (see
[03-committed-seed-rerun.md](03-committed-seed-rerun.md)): 15,075,711c survivalist <= 17,243,161c
cash_out. The release workflow's validity step is therefore blocked by construction.

## Verdict

**Fails closed in the release wrapper, but the decision surface is disconnected.** The gate is not
a publication gate, its verdict is not part of `publishable`, and the committed values guarantee
failure. An operator who reads `dist/validity-evidence-collection.json#publishable` gets a
different answer from the process exit code.

## Findings

- **H2** (High): baseline gate is outside the publication gate and outside `publishable`.
- **M3** (Medium): `--self-check --baseline <file>` silently ignores the file.
- **M5** (Medium): collection artifact can say `publishable: true` beside a failed `baselineGate`.

## Fix

Add an optional `baselineGate` section to `ValidityEvidence` (or a `verifyBaseline` verifier) and
make it a mandatory gate on the publication path; include `baselineGate.pass` in
`runCollection`'s `publishable` (and in `writeReleaseJson`'s condition). In `runSelfCheck`, reject
an unrecognised `--baseline` value with exit 2 instead of ignoring it.
