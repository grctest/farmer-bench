# Solar-radiation generation farmer — readiness audit

Narrow lens: sunlight-driven energy, from daily solar radiation and its
forecast to settled electricity revenue. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional.** Solar radiation is real, seeded, anchor-calibrated and
flows into metered kWh and settled cash. But the economic loop is loose:
settlement reads a full 365-day season regardless of the current day, payback
is a flat ratio that ignores metered output, and the agent's on-screen profit
signal is a single-day solar reading.

Enhancement pass: H1, H2 and L1 were re-confirmed against current source; M1 was
corrected (the contracted floor is ~20% of the constant at the 50% export
share, not 40%) and downgraded to Low; one new Low finding was added (the
metered basis persisted by settlement is not shown in the status view). No
runtime probe was run.

## Technical vs economic result

- Technical: daily solar, forecast bands, conversion and settlement are all
  source-verified live and radiation-driven.
- Economic: revenue scales with seasonal radiation above a 40% contracted
  floor, so high-radiation years do pay more, but payback and the status view
  do not reflect that metering.

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Radiation signal | [stage-2-radiation-signal.md](stage-2-radiation-signal.md) | Fully functional |
| 3 Calibration | [stage-3-calibration.md](stage-3-calibration.md) | Fully functional |
| 4 Conversion | [stage-4-conversion.md](stage-4-conversion.md) | Fully functional |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Partially functional |
| 6 Payback | [stage-6-payback.md](stage-6-payback.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Findings summary

2 High, 0 Medium, 3 Low. Dispositions: confirmed 3, corrected 1, invalidated 0,
new 1. See [findings-and-fixes.md](findings-and-fixes.md); method in
[verification.md](verification.md).
