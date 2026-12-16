# Findings and fixes - The irrigation pivot (irrigation_pivot)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PV-CAL-SCOPE | Low | Open | Calibration clock covers only twelve machine kinds |
| PV-WINTER-FEE | Medium | Historical, not re-verified | Winterisation posts a lay-up fee without a delivered machine binding |

## PV-CAL-SCOPE - Calibration clock covers only twelve machine kinds

**Severity:** Low  
**Status:** Open

**Claim.** `CALIBRATION_KINDS` prices overdue calibration for twelve kinds; a machine that matches none (for example a bare tractor with no paired implement) gets no calibration consequence at all, so the 'stale calibration' worst case is unreachable for it.

**Evidence.** Source-verified: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` and `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` requires a catalog-applicable kind.

**Fix.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`

**Regression scenarios.**

- Positive: Every catalog machine either maps to a calibration kind or its status explicitly says calibration does not apply.
- Negative: A paired implement's overdue calibration must change a persisted outcome, and an unpaired machine must not be able to claim a calibration benefit it never had.

## PV-WINTER-FEE - Winterisation posts a lay-up fee without a delivered machine binding

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The winterisation path can post the lay-up fee while the pivot is not actually delivered/bound, so the fee is charged without the protected-asset state that justifies it.

**Evidence.** Prompt note records this as open; the fee is `MACHINE_LAY_UP_COST_CENTS` (8,500) via `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` and the pipe outcome is `src/farmbench/engine/water-rights.ts#burstPipeOutcome`. Not re-probed here.

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`

**Regression scenarios.**

- Positive: Winterising a delivered pivot clears its burst exposure for the year and posts exactly one fee; winterising an undelivered one is refused.
- Negative: A second winterisation in the same year is a non-destructive no-op with no second fee.

Back to the [pack index](README.md).
