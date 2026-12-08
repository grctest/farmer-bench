# Consequence audit — sugar beet (`sugar_beet`)

## Scope
Audit of the `sugar_beet` annual root crop, its crop-scoped lifter
(`beet_defoliator_lifter`), the cooperative contract gate, root clamp holding,
and the following-field plow/rotation legacy. Source-first against
`src/farmbench` and `lat.md/`; prior reports are historical only.

## Run identity
- seed `1` (repeat `2`, `3`); ruleset `standard`; opening scenario "standard diversified farm"
- observability `full`; livestock detail `herd`; perturbation `baseline`
- difficulty `standard`; stance `pragmatist`; horizon `365` days (`730` for rotation/year-boundary claims)
- **Runtime behaviour: not re-probed.** No dispatcher probe was authorized; no tests/lint/typecheck/lat CLI run.

## Evidence classes used
- **source-verified** — read directly in current source (`file:line`).
- **committed-artifact** — catalog JSON / lat.md text, not rechecked in code.
- **historical** — prior audit knowledge, may be stale.
- **runtime-probed** — none in this report.

## Overall verdict
**Partially functional.** (`original verdict -> enhanced verdict`: Partially functional -> Partially functional.)

Enhancement pass: 1 confirmed / 2 corrected / 0 invalidated / 2 new. The new Critical is that the
default zoned harvest path bypasses sugar-beet lift settlement (lifter scope, tare, sucrose/tare
grade, frost, storability); SB-03's value-factor question is now resolved in source (capped at the
grade-adjusted quote). No runtime was re-probed.

The sugar-beet loop is real and well-instrumented on the core axes: planting
timing, calibrated late-planting loss, final-planting void, harvest lifter
scoping (tare/breakage), sucrose/tare grading, clamp decay and frost exposure,
holding-window alerts, paid clamp protection, and the plow obligation. The
following gaps keep it short of fully functional:

- Unharvested sugar beet has **no** unharvested-history marker, so a skipped
  harvest does not carry the bounded fitness haircut that pumpkin and dry bean
  receive (`src/farmbench/engine/field-history.ts:694`).
- The `protect_clamp` precondition response names `configure_root_store` as the
  enabling tool, but `protect_clamp` is dispatched by `manage_storage`
  (`src/farmbench/tools/registry/storage.ts:177` vs `:1856`).
- Economic value-factor-above-1 cash behaviour could not be fully traced to a
  single settlement authority within the audit budget (see verification.md).

## Technical-support result
Strong: tool, handler, engine mutation, Night decay, alerts and ledger paths are
present and source-linked for planting, harvest, storage and sale. See
`gate-*.md`.

## Economic result
Mostly sound: quality moves lot value through `advanceStoredCropQuality` and the
contract/fallback factor is priced (0.8× spot fallback for unsigned lots). The
value-factor-above-1 cap is not proven to be one authority end-to-end.

## Files
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
