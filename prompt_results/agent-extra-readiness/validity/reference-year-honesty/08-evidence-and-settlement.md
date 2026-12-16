# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce an observable pass/fail from the drift check?

**Yes, with two caveats (source-verified).**

- Observable: the script prints `Reference year verified (...)` on success and
  a numbered drift list on failure, exiting 1 (check-reference-year.ts:374-397).
- Enforced: `reference-check` is a `RELEASE_COMMANDS` step (release.ts:183), and
  `runReleaseWorkflow` stops on its nonzero exit, so `dist/release.json` is
  withheld. It is not a V1-V9 gate and `farmbench publish` does not consult it.
- Caveat 1: the full run also asserts README prose. The current `README.md`
  contains no `seeds 1-3: ... cents` line (grep finds none; the file has 38
  lines), so the full check reports `README.md profit figures drift from the
  committed artifact` and exits 1 even when every numeric field matches. This
  is a real, source-verified release blocker.
- Caveat 2: V5 `ReferencePolicyEvidence` is not populated from this artifact.
  `collectPartialReferenceEvidence` (reference-sample.ts:183) is explicitly a
  partial attestation with `gate: null`, and nothing in `--collect` or
  `--self-check` supplies `referencePolicy`. V5 can pass on asserted values
  `{ticks: 1460, navCents, viable: true}` with no run behind them
  (gates.ts:908-921).

## Settlement

The reference year touches no farm state. Its verdict is advisory to the
validity gate set and blocking only inside the release wrapper.
