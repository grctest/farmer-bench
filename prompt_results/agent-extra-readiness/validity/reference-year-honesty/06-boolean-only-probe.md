# Stage 6 - Boolean-only probe

Try mismatched NAV/profit/lot figures paired with a consistent `profitable` boolean; does the check pass or fail?

## Static probe

The suspected seam is that the checker compares only the recorded `profitable` boolean. It does not:

- `check-reference-year.ts:200-219` iterates `openingNavCents`, `terminalNavCents`, `profitCents` and `harvestedCropLots` and pushes a problem on any inequality with the recomputed attempt.
- `:184-189` separately compares `profitable`.
- The floor consistency block (`:159-173`) checks the *recomputed* attempt's `profitable` against `profitCents`.

Therefore: an artifact edited so that `profitable` stays consistent with the (unchanged) boolean but `profitCents`/NAV/lots are altered **fails** on the numeric comparison. The suspected boolean-only seam is **not present**.

A weaker variant does pass: editing a field that is recorded but not compared - `mechanicScenarios[].terminalNavCents`/`profitCents`, or metadata such as `driver`/`days` - leaves the check green (stage 5).

## What works

The core attempt record is compared field by field, and `--explain` prints the exact committed-versus-recomputed diff (`check-reference-year.ts:360-375`), which makes a mismatch reviewable.

## What is broken or missing for an agent

1. The `--explain` diff only includes fields passed through `recordDifference`; the unchecked scenario/metadata fields never appear, so the diff looks complete when it is not.
2. `harvestedCropLots` is 0 in every committed attempt, so its comparison is `0 === 0`: it cannot currently distinguish a harvest regression from a no-op harvest. It is honest but vacuous.

## How to fix

- Extend `recordDifference` to every recorded field (metadata and scenario NAV/profit) so `--explain` covers the whole artifact.
- Fix or rename the harvested-lot field so it is nonzero when the scripted year harvests.

## Evidence class

Source-verified static probe. Runtime not re-probed.
