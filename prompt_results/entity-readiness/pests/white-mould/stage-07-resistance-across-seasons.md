# Stage 7 — Resistance across seasons

**Verdict: Fully functional.** Repeated same-mode sprays on soybean persist a real
penalty through work orders; `projectResistanceTrajectory` remains advisory/tests-only
and is not credited as settled state.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `resistanceFactorAfterSpray`, `RESISTANCE_*` constants, `fieldMoaResistance` exported. |
| R | pass | Reached from booking block, field status, agronomy efficacy and invariants. |
| X | pass | Booking refuses extreme resistance; staleness/flags derived from completed orders. |
| F | pass | Resistance reduces spray reset efficacy (`agronomy.ts:1078–1082`) and blocks extreme same-mode passes. |
| O | pass | `fieldDecisionProjection` and status publish persisted same-mode resistance. |
| S | pass | Rebuilt from persisted work orders, including prior-year streaks; invariant bounds 0–1. |
| P | not re-probed | A second season was not executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Selection math | `application-constraints.ts#resistanceFactorAfterSpray` 1785–1806 | source-verified | `+0.15` underdose, `+0.1×streak` at `RESISTANCE_SAME_MODE_TRIP=2`, `+0.05` tank-mix conflict; clamp 0–1. |
| Constants | `application-constraints.ts` 1774–1777 | source-verified | `RESISTANCE_SAME_MODE_TRIP=2`, `RESISTANCE_UNDERDOSE_INCREMENT=0.15`. |
| Per-pass accrual | `application-constraints.ts#resistanceStampAfterPass` 1823–1840; caller `crop-operations.ts:211` | source-verified | `+0.06` per same-mode pass, live at spray settlement. |
| Rebuild | `agronomy.ts#fieldMoaResistance` 623–732 | source-verified | Rebuilds per-mode peak from completed `spray_field` orders, prior-year streak reset at year boundary, mechanical weed relief. |
| Efficacy consequence | `agronomy.ts` 1713, 1078–1085 | source-verified | `sprayResistance = min(0.5, fieldMoaResistance)`; `efficacy = 1 − resistance`, floor 0.5. |
| Booking block | `field-work-resistance.ts#sprayThresholdBlock` 220+; `sprayResistanceDecision` | source-verified | Extreme same-mode resistance refuses booking. |
| Observation | `observe-alerts.ts` 2555, 4010; `field-work-resistance.ts:32` | source-verified | Publishes persisted factor and last spray record. |
| Invariant | `state/invariants.ts#assertFieldChemicalState` 701–719 | source-verified | Bounds resistance 0–1 each tick. |
| Advisory projection | `pests.ts#projectResistanceTrajectory` 1294–1329; only `tests/unit/engine/pests.test.ts` | source-verified | No `src/` caller; not settled state. |

## Complete trace

- `fieldMoaResistance` reads completed spray orders, applies `sprayModeOfAction` and
  `sprayResistanceFlags` (underDose/tankMixConflict), calls `resistanceFactorAfterSpray`
  per pass (669, 720), and resets the streak at a year boundary (640–644). Peak per
  mode is returned. Repeated same-mode fungicide passes on soybean therefore persist.
- `agronomy.ts#fieldPestQuality` consumes the factor at 1713 and reduces the
  post-spray quality reset at 1078–1085; `fieldMoaResistance` also feeds the
  `fieldDecisionProjection` observation and the booking block.
- `projectResistanceTrajectory` is exported but has **no production caller**; it
  exercises the same `resistanceFactorAfterSpray` math hypothetically. Correctly
  advisory (WM-04 label applies).

## Findings

- No new resistance finding. The known caveat (projection advisory-only) is tracked
  as **WM-04 (Low)** in stage 3.

## Resolved since prior audit

"Resistance compounds through `resistanceFactorAfterSpray`" is confirmed from current
source at `agronomy.ts:669/720` and `spatial-nutrients-spray-health.ts:860`; the
projection remains advisory as documented.

**Evidence class:** **source-verified**; no runtime probe.
