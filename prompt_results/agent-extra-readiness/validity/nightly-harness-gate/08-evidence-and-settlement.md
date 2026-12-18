# Stage 8 - Evidence and settlement

The final question: **does a fixed-seed regression produce an observable release block, or is the nightly artifact advisory?** On the current code the answer is: the artifact is advisory, and the one live blocking seam is unreachable.

## What the loop expects

A regression detected by the nightly should (a) be recorded in a reviewable artifact, (b) be compared with the previous accepted state, (c) flip a gate that refuses publication, and (d) be visible to an agent afterward. The prompt's persona also expects the 365-day season to be represented in the sample.

## What works

- The nightly harness genuinely settles engine state for its driver samples: `runLifecycleDriver` creates a run and advances it, and `driverWithinBand` compares the driver's own opening NAV with its terminal NAV (`nightly-harness.ts:314-330`, `lifecycle-drivers.ts:437-455`). It is a real simulation, not a `true` constant.
- The exploit samples execute the real bot suite, and the metamorphic suite executes the real relations (`nightly-harness.ts:279-309`).
- V11 exists in the gate ladder and, in the strict publication profile, must be present and passing (`gates.ts:340-361`). In `farmbench publish --collect-harness` a blocked nightly does refuse publication - the machinery for a real block exists.

## What is broken or missing

- **F-01 (Critical) - the blocking seam is unreachable.** The publish step that could block on V11 cannot pass V10 (F-04), and the collect step that precedes it force-fails V11/V13 (F-01). The release workflow therefore never produces a block attributed to the nightly, and never produces a successful release either.
- **F-02 (High) - no regression baseline.** A regression that stays inside the absolute checks and the wide provisional driver bands produces the same `blocked: false` verdict; the artifact hash is never compared with a committed baseline (stage 5), and V11 does not even see the seed-set hash (stage 3).
- **F-10 (Medium) - not observable.** The release report and nightly artifact are not stored with the run and no route serves them (`src/_astro/src/game/release-evidence.ts:98-104`; grep finds no `release.json`/`nightly-report.json` consumer outside `scripts/release.ts`). The dashboard can only show a static "not published" row. `src/_elysia/app/src/validity-summary.ts:460-518` claims `releaseConsults: true` for the wiring step `validity:gates --collect -> publish`, a hardcoded string that omits the nightly step and is not derived from `RELEASE_COMMANDS`.
- **F-11 (Medium) - the nightly is run repeatedly and nothing persists.** Per release it runs once inside `validity-publish` (`--collect-harness`) and again in `nightly-gate`; the JSON-evidence path and `--self-check` each run it again. Every run is independent, and `dist/` is gitignored (`.gitignore:5`), so no artifact survives a checkout. There is no shared artifact, no deduplication and no way to relate the four runs.
- **F-16 (Low) - nothing schedules the "nightly".** The repo contains no CI workflow, cron or scheduler invoking `validity:gates --nightly`; it runs only inside a manual release dry run or by hand. The name promises a cadence the repo does not implement.

## Settlement verdict

| Question | Answer |
| --- | --- |
| Does a fixed-seed nightly run deterministically settle state? | Yes, for 10 day drivers over 1 day, plus one engine sample of 1-7 days |
| Is a 365-day season sampled by the nightly? | No - `horizonsSampled: [1]`, `yearDriversIncluded: false` (F-03) |
| Is the artifact compared with a committed baseline? | No (F-02) |
| Can a nightly regression block a release? | Only via an absolute failure, and only if the release could reach the step - it cannot (F-01) |
| Can an agent observe the nightly result? | Only the CLI stdout / `dist/nightly-report.json`; not in the farm UI (F-10) |

## How to fix (end-to-end)

1. Run the nightly **once** early in the release, with year drivers and a 365-day horizon, under a pinned master seed.
2. Commit its baseline artifact and pass `--check` in the same command.
3. Feed `reportHash`, `seedSetHash`, counts and scope into `ValidityEvidence['nightly']` and compare them in `evaluateNightly`.
4. Set `baselinePass` from `evaluateRecomputedBaselineReleaseGate`.
5. Persist the artifact with the release result, serve it, and show it in the release panel instead of the "not published" row.
