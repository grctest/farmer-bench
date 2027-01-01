# 9. Failure isolation

## Contract
A harness exception or provider failure becomes a non-rankable attempt that still occupies its declared slot, is recorded once, and is not retried on resume; harness failures get one same-seed replacement (`lat.md/scoring.md#Failure attribution`, `lat.md/season-workflows.md#Cost and closure reporting`).

## Evidence
- Code: `orchestrateSeason` catches the error, records a `failed` progress event with `failureClass: 'harness_error'`, and pushes the failure outcome once (no retry loop).
- Code: after settling, replaceable failures are replaced once on the same seed via `replaceHarnessFailedAttempt`; replacements are not themselves replaced (`!runId.includes(':replacement')`).
- Probe: `close.unreplaced: threw: Harness failure audit-season:alpha:s1:1 requires a started or fin...`.
- Probe: `replace.count: 3`; `replace.sameSeed: true`; `close.replaced: 1`.

## What works
- Harness faults are sealed as non-rankable manifests occupying their slot.
- Same-seed replacement is enforced at close (`assertSeasonCloseable`).
- Non-harness failures are not replaced.

## Gaps
- None observed beyond the preflight adapter-construction gap noted in stage 3.

## Fix
- None.

