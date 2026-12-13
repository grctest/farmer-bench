# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that waivers respect scope, or is the review advisory?

## What works

- The calibration report is observable JSON: band results, acceptance gate, reviews, accepted/rejected lists and blockers (`scripts/calibration-report.ts:1410-1445`), and it exits nonzero when blocked (`:1442-1448`).
- The release workflow runs the calibration report before the validity gates and stops on failure (`scripts/release.ts:129-139`), so a blocked acceptance gate blocks release.
- The V8 metric object carries `withinBand` and `waived`, and `evaluateCalibration` fails any out-of-band metric without `waived: true` (`src/farmbench/validity/gates.ts:906-927`).

## What is broken or missing for an agent

1. **No connection to a played season.** Observations come from the operator evidence file and catalog-derived values, not from a `--seed 1` farm run; there is no seed-to-band settlement.
2. **The scope check is advisory at publication.** The V8 gate accepts any caller-supplied `waived` boolean; the acceptance gate that enforces scope is only consulted inside the calibration report script, and its blockers are surfaced but not decisive in `evaluatePublicationGate` (`publish-gate.ts:93-126`).
3. **Expiry is frozen** at `2026-11-14` (`calibration.ts:1567`), so "expired" cannot be observed today without passing a date that no production caller passes.
4. Runtime not re-probed: no claim is made about the actual band values of a 365-day season.

## How to fix

- Thread the acceptance gate result (and its `asOf`) into the V8 evidence and the publication decision.
- Derive observations from a completed run so the 365-day year is the evidence source.
- Keep `CALIBRATION_REVIEW_AS_OF` as a test fixture only.

## Evidence class

Source-verified. Runtime not re-probed.
