# Orientation

Stage: read the nightly and baseline docs; does the agent see what the nightly harness samples and what blocks a release?

## What the design docs promise

- `lat.md/validity.md#Nightly harness` (lines 13–17): `runNightlyHarness` executes `NIGHTLY_EXAMPLE_COUNT` (20,000) randomized examples over four probe families and, per day-granularity driver, `NIGHTLY_DRIVER_SAMPLES` (2) seeds run twice for determinism and band membership; `blocked` is true for zero samples, any failure, non-determinism, out-of-band drivers, and below-minimum counts when `requireMinimums` is set; `buildNightlyArtifact` wraps the report in `schemaVersion: 1` with a canonical `reportHash`.
- `lat.md/validity-evidence.md#Baselines` (lines 7–13): operator baselines are recomputed and `evaluateBaselineReleaseGate` / `evaluateRecomputedBaselineReleaseGate` block release on regression.
- `lat.md/validity.md#Publication gates` (lines 7–11, 73–79): V11 is emitted when nightly evidence is supplied, `evaluateNightly` fails closed on a blocked report, a failing baseline gate or zero samples, and `validityReleaseReport` requires the strict V1–V13 profile.
- `lat.md/scripts-and-tooling.md` (line 63): `runReleaseWorkflow` runs `RELEASE_COMMANDS` in a fixed order including the `--nightly --require-minimums` gate.

## What the agent can actually see

- The design is documented in the repo (`lat.md/validity.md`, `lat.md/validity-evidence.md`), so a reader of the docs can learn the sample shape and blocking rules.
- The public read-only tool `get_validity_status` (`src/farmbench/tools/registry/observe.ts:385-418`) returns `gateIds`, `strictGateIds`, schema-rollout counts, authority liveness, catalog provenance and the publication command.
- It does **not** expose the nightly sample counts, drivers sampled, horizon, `blocked` state, `baselinePass`, `reportHash` or `seedSetHash`. No dispatcher tool runs or reads the nightly gate.

## Works

- Docs clearly state what the nightly harness samples and what makes `blocked` true.
- V11 is named as the nightly/publication gate in `lat.md/validity.md#Publication gates`.

## Broken or missing for an AI agent

- Orientation through the public tool surface is incomplete: an agent playing a 365-day season sees the gate *ids* but not the nightly scope or whether a release is blocked. The nightly harness is invisible to the agent's tool calls.
- The README does not mention the nightly gate or its baseline/report-hash contract.

## How to fix

- Extend `get_validity_status` data with a nightly summary (`examples`, `driverSamples`, `driversSampled`, `horizonsSampled`, `yearDriversIncluded`, `blocked`, `baselinePass`, `reportHash`, `seedSetHash`) sourced from a persisted report artifact, and describe it in the tool description.
- Add one sentence to `README.md` pointing at the validity release gate and the nightly artifact.

## Evidence

- Source-verified: `lat.md/validity.md:13-17`, `lat.md/validity-evidence.md:7-13`, `lat.md/validity.md:73-79`, `src/farmbench/tools/registry/observe.ts#get_validity_status`.
- Runtime probe: not performed for the tool call (static inspection of the tool payload); the nightly script itself was probed in stage 2.
