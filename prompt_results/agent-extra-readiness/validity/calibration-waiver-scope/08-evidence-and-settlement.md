# Stage 8 — Evidence and settlement (re-audit)

Question: does a fixed-seed 365-day year produce observable evidence that
waivers respect scope, or is the review advisory?

**Runtime not re-probed (operator constraint).** The answer is derived from a
static import/consumer trace; no season was simulated.

## What the docs promise

`lat.md/validity.md` and `lat.md/validity-evidence.md` describe V8 as one of the
publication gates fed by typed evidence, with calibration evidence assembled by
`#parseCalibrationEvidence`. `lat.md/scripts-and-tooling.md` (line 63) says
`--evidence-out` writes V8 metrics for the validity collector.

## Static trace (current source)

1. A 365-day season is driven by
   `src/farmbench/season/orchestration.ts#orchestrateSeason` →
   `src/farmbench/season/attempt.ts#executeAttempt` →
   `src/farmbench/providers/session.ts#runProviderDay`, or in the CLI by
   `src/farmbench/cli/commands/run.ts#runRunCommand` (`--years 1`,
   `--driver scripted_farm_year`) and `smoke --seed 1`.
2. Nothing on that path imports `src/farmbench/validity/calibration.ts`. A fresh
   grep for `CALIBRATION_BANDS|CALIBRATION_DEVIATION_REVIEWS|deviationReviewFor`
   over `src/` found consumers only in `validity/` (calibration.ts, gates.ts,
   catalog-provenance.ts), `public/ops-validity.ts` (blocker re-export),
   `runner/lifecycle-drivers.ts` (`DRIVER_CALIBRATION_BANDS`, a different
   concept) and `api-manifest.json`. `CALIBRATION_DEVIATION_REVIEWS` is a module
   constant, not a `FarmState` field; no tick system, tool, ledger posting or
   settlement helper reads it.
3. The only producer of V8 metrics is `scripts/calibration-report.ts`, which
   evaluates static observations (stage 2) and writes
   `dist/calibration-evidence.json` (calibration-report.ts:1387–1407).
4. `scripts/validity-gates.ts` consumes it into V8 and the publication gate
   (validity-gates.ts:611–624, 668–678, 684–687).
5. `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` surfaces
   `calibrationBlockers` on the result (publish-gate.ts:117, 140–143) but the
   `allowed` decision (lines 98–102) does not read them (F9).

## Answer

**No.** A fixed-seed 365-day year produces no calibration-band evidence at all.
The season exercises `DRIVER_BANDS` through the nightly harness
(`src/farmbench/validity/nightly-harness.ts:326` →
`src/farmbench/runner/lifecycle-drivers.ts#driverWithinBand`,
lifecycle-drivers.ts:437–461) and produces NAV/score evidence for rankability,
but no `#CALIBRATION_BANDS` result and no review consultation. Within the
benchmark's release machinery the review is a live, scope-checked input to the
calibration report; within the farm's 365-day loop it is entirely out of reach,
i.e. advisory-to-invisible. The V8 seam that consumes it trusts a boolean rather
than the review (F1).

## What works

- Season evidence is strong for its own purpose: sealed manifests, rankability,
  archives, NAV bases (`lat.md/scoring.md`).
- The calibration report is a fail-closed release gate with a real exit code.

## What is broken or missing for an AI agent

- No season-derived calibration metric exists in production (F2).
- No review state is persisted, observed or settled anywhere in the loop (F3).
- V8 cannot verify the review at consumption time (F1).

## How to fix

Wire the run-derived sweep into the calibration report (F2), persist/observe the
band-review state if the loop is supposed to see it (F3), and add the V8
calibration verifier (F1). If the review is deliberately release-only, record
that in `lat.md/validity.md` so "advisory to the season" is an explicit design
statement rather than an unexplained gap. See **F1, F2, F3** in
`findings-and-fixes.md`.

## Stage verdict

| Check | Result |
| --- | --- |
| Exposed | No |
| Reachable | Only in the release pipeline, not in a season |
| Functional | Release artifact yes; no settlement or season effect |
