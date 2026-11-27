# Stage 8 — Evidence and settlement

**Intent.** Prompt §3: does a fixed-seed regression produce an observable release block, or is the artifact advisory?

**Probes (real output).**
- Full season: `bun src/farmbench/cli.ts run --seed 1` → `{ seed: '1', steps: 1460, finalHash: '718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3', navCents: 21175513 }` — 365 days × 4 phases genuinely advanced through the public CLI/dispatcher.
- Nightly: `bun scripts/validity-gates.ts --nightly --master-seed 1` → `blocked: false` (stage 2). Tampered driver → `blocked: true`, exit 1 (stage 4).
- Release: `runReleaseWorkflow` → 9 commands, no nightly step, `dist/release.json#checks` has no nightly entry (stage 7).
- A `scripted_farm_year --seed 1` run in the probe workspace ended with `scripted egg sale failed: RESIDUE_REJECTED` (exit 1). This is a driver-level observation, not a nightly-gate finding, and is out of this audit's lens.

**Live-caller chain for the decision.** `runNightlyHarness:250` → `scripts/validity-gates.ts#runNightly:147` (exit code) — terminal. `validityReleaseReport:238` → `evaluateValidityGates:182` — operates on V1–V9 only, never receives `BlockingReport`. `runReleaseWorkflow:44` → `RELEASE_COMMANDS:28` → `writeReleaseJson` — never calls either nightly path. There is no chain from a blocking nightly to a publish/no-publish decision.

**What works.** The simulation, the harness, and the gate's blocking predicate each work in isolation; the seed-1 season and the seed-1 nightly are reproducible and observable on stdout.

**What is broken (settlement).** The nightly artifact is advisory: it is printed, not stored, not hashed into a reviewable artifact, not fed to V1–V9, and not invoked by the release workflow. No regression, however severe, changes a release outcome. An agent playing the season cannot make a blocked nightly "settle" into a release block.

**Fix.** Complete stages 5–7: emit and persist the content-hashed artifact, add a nightly field to `ValidityEvidence` evaluated by `evaluateValidityGates`, and add the `--nightly` step to `RELEASE_COMMANDS`. Then assert end-to-end in a test: tamper a driver band, run the release workflow with an injected runner that executes the real nightly script, and require `ok === false` plus a `nightly-gate` entry with `exitCode === 1` in `dist/release.json`.
