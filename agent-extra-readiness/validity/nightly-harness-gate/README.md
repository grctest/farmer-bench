# Nightly-harness-gate farmer — audit index

Scope: one narrow systems lens — **is the seeded nightly validity artifact actually reviewed and able to block a release on regression?** Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, then tracing the nightly gate into the publish/no-publish path. No live model provider was invoked.

Design docs read (per prompt §1): root `README.md` and every non-test `lat.md/*.md` doc. Focus docs: `lat.md/validity.md#Nightly harness`, `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Baselines`.

## Probe baseline (all real, no fabricated output)

- `bun scripts/validity-gates.ts --nightly --master-seed 1` → exit **0**, JSON `kind: 'nightly_gate'`, `blocked: false`, `examples: 20000`, `driverSampleCount: 2`, 20 `driverSamples`, empty failure arrays.
- Same command with `driverWithinBand` forced false in a throwaway copy → exit **1**, `blocked: true`, all samples `inBand: false` (source restored afterwards).
- `runNightlyHarness({ examples: 4, driverSamples: 1, requireMinimums: false })` → `blocked: false`; with `requireMinimums: true` → `blocked: true`; zero examples or zero driver samples → `blocked: true`.
- `bun src/farmbench/cli.ts run --seed 1` → full 365-day season, `steps: 1460`, deterministic `finalHash`, `navCents: 21175513`.
- `runReleaseWorkflow` with an injected command runner → 9 commands, **no** `validity-gates`/`--nightly` step; `dist/release.json#checks` contains those same 9 names.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Docs promise a reviewable artifact and a blocking gate |
| 2. Harness invocation | [stage-2-harness-invocation.md](stage-2-harness-invocation.md) | Works: 20k examples + 2×10 driver samples execute |
| 3. Blocking report | [stage-3-blocking-report.md](stage-3-blocking-report.md) | Partly observable: seed-set hash computed but not emitted |
| 4. Regression probe | [stage-4-regression-probe.md](stage-4-regression-probe.md) | Blocking flips, but `requireMinimums` never enabled in production |
| 5. Artifact wrapping | [stage-5-artifact-wrapping.md](stage-5-artifact-wrapping.md) | Broken: `buildNightlyArtifact` has no caller |
| 6. Baseline gate | [stage-6-baseline-gate.md](stage-6-baseline-gate.md) | Advisory: V1–V9 has no nightly field; baseline gate only behind `--baseline` |
| 7. Release wiring | [stage-7-release-wiring.md](stage-7-release-wiring.md) | Broken: release metadata check only, no gate invocation |
| 8. Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Artifact is printed and forgotten |

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three: **Critical** release-workflow bypass, **High** dead artifact builder, **High** `requireMinimums` never set by the CLI.
