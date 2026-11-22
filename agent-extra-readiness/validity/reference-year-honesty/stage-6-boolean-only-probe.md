# Stage 6 — Boolean-only probe

## Hypothesis under test

The prompt flags a suspected dead/advisory seam: "the check may compare only a recorded `profitable` boolean for drift, so mismatched NAV/profit/lot figures paired with a consistent boolean can pass".

## Probe (no fabricated result)

Backup taken, artifact patched for seed 1 with `openingNavCents=1`, `terminalNavCents=2`, `profitCents=3`, `harvestedCropLots=999`, while leaving `profitable=false`, `outcome='completed'` and `finalHash` unchanged (consistent with the recomputed year):

```
$ bun scripts/check-reference-year.ts
Reference year drift detected:
  - openingNavCents drift for seed 1: 1 != 26586000
  - terminalNavCents drift for seed 1: 2 != 20951406
  - profitCents drift for seed 1: 3 != -5634594
  - harvestedCropLots drift for seed 1: 999 != 1
Regenerate with `bun run reference:year` and review the change.
EXIT=1
```

Artifact restored; md5 back to `ac4a0e533101a923d7e08e5085d6aa57`; re-check passed.

Complementary probe — flip only `profitable` to `true` for seed 1, numbers untouched:

```
Reference year drift detected:
  - profitability drift for seed 1
EXIT=1
```

## Verdict

**The suspected seam is closed.** `scripts/check-reference-year.ts:46-58` compares all four numeric fields in addition to the `profitable` boolean (lines 37-45). A consistent boolean cannot hide mismatched NAV, profit or lot figures, and the boolean itself is also compared. This is an observed, not documented-only, result.

## Residual gaps exposed by this probe

- The four numeric fields are compared for *equality with a fresh run*, never against a decision threshold: `profitCents=-5634594` passes as long as the recomputation agrees (Stage 7).
- Header fields remain unvalidated (Stage 3), so the same numeric comparison can certify an artifact with a false `driver`/`days`/`ruleset`.
- The drift verdict still does not reach a gate (Stage 8).

## How to fix

No fix is needed for the boolean-only comparison itself. Preserve it with a regression test that plants each of the five field drifts independently, and add the header validation and gating fixes recorded in `findings-and-fixes.md`.
