# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## Source-level evidence (runtime not re-probed)

- Each of the three payment paths (explicit tool, Night lifecycle pass, Night expiration pass) checks the persisted completion marker before posting, and writes it in the same state transition as the posting. Therefore, in a deterministic single-threaded season, the second path to reach a record sees the marker.
- The scored NAV fold excludes settled records, so a settled record cannot be counted both as cash and as an asset (`ecosystem-markets.ts:591-596`, `scoring.ts:306-316`).
- No path clears the note: verification spreads the existing record (`ecosystem-markets.ts:370+`), and nothing filters records out of the array in the audited paths.
- The adversarial ways to double-credit would be a second record for the same eligibility (guarded by `ecosystemStackingConflict`/`ecosystemEnrollmentDuplicate`, per `lat.md/marketing-channels.md#Ecosystem markets`) or a marker-clearing rewrite; neither exists in source.

## What is missing for a fully evidenced claim

- No `--seed 1` dual-path run was executed. The decisive probe and its expected envelope are in [05-dual-path-probe.md](05-dual-path-probe.md).
- No regression test pins the cross-path idempotency; the three Low findings (`E-01`..`E-03`) are consistency debts around an otherwise sound guard.

## Verdict

At-most-once settlement is source-verified across the explicit tool and both Night paths. Runtime not re-probed (environment restriction, not a source finding).
