# Stage 7 - Release wiring

Question: does `runReleaseWorkflow` consult evidence completeness at all?

## What works

Yes, indirectly and directly:

- The `validity:gates --collect` step (`scripts/release.ts:141-158`) exits nonzero unless `publishable`, and `release.ts:308-312` requires the written collection artifact to say `publishable === true`.
- The `validity-publish` step (`release.ts:159-170`) runs `farmbench publish --evidence`, whose `evaluatePublicationGate` calls `validityEvidenceComplete` and includes it in `allowed` (`src/farmbench/validity/publish-gate.ts:68-91`).
- `runReleaseWorkflow` aborts on the first nonzero step (`release.ts:290-299`).

## What is broken

The release does not require the strict profile: `evaluatePublicationGate` is called without `--strict` (`release.ts:159-170`), so V10-V12 may be absent. That is documented as conditional (`lat.md/validity.md:73-75`), but it means "complete" in the release means "the mandatory ten", not "all thirteen". Also `dist/release.json` is written from the collection's `publishable` even when a later step failed (`release.ts:459-514`), so the artifact can record `validity.publishable: true` while `ok` is false.

## Fix

Pass `--strict` for release publication and include `result.ok` in the `writeReleaseJson` publishable condition.

Runtime: not re-probed.
