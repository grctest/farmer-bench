# 08 — Evidence and settlement

**Loop stage:** does a fixed-seed 365-day year produce observable evidence that waivers respect scope, or is the review advisory?

## Answer

**No — the fixed-seed year produces no waiver-scope evidence.** The waiver decision is a release-time gate over a static operator evidence file; it is not part of the 365-day simulation, and nothing in a run's score, archive or observation records a deviation review.

## Release path (live, source-verified)

`scripts/release.ts#RELEASE_COMMANDS`:

1. `bun run calibration:report -- --report-only --evidence-out dist/calibration-evidence.json`
   → `scripts/calibration-report.ts:1511` writes `v8.metrics` (with `observed`, `unit`, `disposition`, `waived`, `sourceId`, `asOf`, `decision`, `expiresOn`) plus accepted/rejected lists.
2. `bun run validity:gates -- --collect --base … --calibration-evidence dist/calibration-evidence.json …`
   → `scripts/validity-gates.ts:627` parses the artifact; `evaluateValidityGates` runs V8.
3. `bun run farmbench publish --evidence …`
   → refuses unless V8 and all other gates pass.

So the scope check is enforced and observable at release (the artifact is produced and the gate re-derives it), but it does not settle any farm action.

## Fixed-seed season probe

`bun run farmbench run --seed 1 --driver noop_loop --years 1 --execution-path dispatcher`:

- completed in 29m26s, 1304 steps
- `finalHash: 3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d`
- `navCents: 4,249,496`
- result contains no calibration/waiver fields.

Filename for the probe output: `/tmp/season-seed1b.log`.

The committed reference year (`docs/reference/scripted-year-baseline.json`, `scripted_farm_year`, seed 1) records a completed 365-day dispatcher year: `terminalNavCents 12,064,668`, `profitCents −23,045,970`, `harvestedCropLots 0`. It also carries no calibration/waiver evidence.

## What this means for the lens

- The "review is advisory" hypothesis is **false** at the release gate: a bad waiver blocks V8 and the publication gate.
- The "the season produces evidence that waivers respect scope" hypothesis is **false**: there is no run→calibration link at all. A full year tells you nothing about waiver scope.
- The farmer persona cannot observe or influence this loop.

## Evidence

- `source-verified`: `scripts/release.ts` `RELEASE_COMMANDS`; `scripts/calibration-report.ts:1511`; `scripts/validity-gates.ts:627`; `docs/reference/scripted-year-baseline.json`.
- `runtime-probed`: 365-day `--seed 1` CLI run; smoke run (`bun run farmbench smoke --seed 1`, 4 ticks).
- `season-probed`: 1304 dispatcher steps, completed.

## Fix

If the benchmark is expected to make the link agent-visible, add run-calibration evidence collection and an observation field; otherwise document the release-only contract so this prompt's season expectation is not repeated. See `findings-and-fixes.md#F-03`.
