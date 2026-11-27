# Nightly-harness-gate farmer — readiness audit index

Scope: **the seeded nightly validity artifact is reviewed and can block a release on regression.** Persona: an agent running `scripts/validity-gates.ts --nightly --master-seed 1`, a fixed `--seed 1` season, then checking whether the artifact is consulted by `runReleaseWorkflow`. Verdict: **BROKEN / ADVISORY — the harness executes and blocks on regression, but its report never reaches a release decision and its content-hashed artifact builder is dead code.**

Evidence legend: **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/{nightly.json,selfcheck.json,collect.json,probe.out}`). No source edited.

## Probe results (runtime-probed)

| Probe | Command | Observed |
|---|---|---|
| Nightly gate | `bun run validity:gates -- --nightly --master-seed 1 --pretty` | exit **0**; `kind:'nightly_gate'`, `blocked:false`, `examples:20000`, `driverSampleCount:2`, `exampleFailures:0`, `driverSamples:20`, `metamorphicFailures:0`, `exploitViolations:0` |
| Seed-set hash in output | same JSON | **absent** (`seedSetHash` key not printed) though `BlockingReport.seedSetHash` exists in the harness result |
| Self-check release | `--self-check --baseline committed` | exit 1; `release.publishable:false`, missing V1–V5/V8 |
| Collect release | `--collect --baseline committed` | exit 1; no nightly section |
| Artifact builder | caller grep | `buildNightlyArtifact` — **zero callers** |
| Release wiring | `RELEASE_COMMANDS` | no `--nightly` step; `dist/release.json` has no `nightly_gate` entry |

## Stage documents

1. [Orientation](01-orientation.md) — nightly sampling contract and blocking report.
2. [Harness invocation](02-harness-invocation.md) — 20,000 examples and driver samples.
3. [Blocking report](03-blocking-report.md) — `blocked`, failures, samples, seed-set hash.
4. [Regression probe](04-regression-probe.md) — lowering counts / tampering a driver.
5. [Artifact wrapping](05-artifact-wrapping.md) — `buildNightlyArtifact` reachability.
6. [Baseline gate](06-baseline-gate.md) — regression evidence into V1–V9.
7. [Release wiring](07-release-wiring.md) — `runReleaseWorkflow` invocation.
8. [Evidence and settlement](08-evidence-and-settlement.md) — observable release block.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical [S]** — `buildNightlyArtifact` is dead code (zero callers); no content-hashed nightly artifact is ever produced.
2. **High [S]** — `runReleaseWorkflow`/`RELEASE_COMMANDS` never invokes `--nightly`, and `dist/release.json` has no `nightly_gate` check entry.
3. **High [S/R]** — nightly `blocked` is never fed into `evaluateValidityGates`; `--self-check`/`--collect` reports contain no nightly section.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/validity.md#Nightly harness:13-17`, `#Publication gates:7-11`, `lat.md/validity-evidence.md#Baselines:7-11`, `lat.md/design-decisions#Evidence over claims:51-57`, `lat.md/scripts-and-tooling.md#Catalog and methodology:23-29`.
