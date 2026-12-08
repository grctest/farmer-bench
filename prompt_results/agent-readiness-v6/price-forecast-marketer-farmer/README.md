# Price-forecast marketer farmer — audit index

Narrow-lens audit of the forecast-driven seller persona in FarmBench.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional.)

### Enhancement pass

Counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new. Enhanced severity totals: Medium 2,
Low 4, High 0, Critical 0. PFM-02 was corrected for incomplete scope (the frost advice branch also
bypasses the regime-aware weather resolver); PFM-01/03/04/05 re-verified unchanged; NEW-01 (Low)
adds the missing `enablingTool`/deadline on market-report alerts. No runtime was re-probed. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

- **Technical support:** The information, forecast, marketing-plan, market-rhythm and
  spot/forward sale surfaces are registered, provider-visible, live-caller wired and
  mostly state-derived. Source tracing finds no core-loop blocker. Several readout and
  boundary defects remain (see findings).
- **Economic result:** **Not established.** No fixed-seed 365-day dispatcher probe was
  authorized, so persona profitability is not claimed. Source-only reasoning cannot
  prove a dispatcher path succeeds.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** |

## Evidence classes used

- **source-verified** — read in current code, cited `file:line`.
- **committed-artifact** — persisted material in the repository (none new here).
- **runtime-probed** — none; no dispatcher probe was authorized.
- **historical** — prior audit notes referenced only for context, never for status.

## Stage documents

1. [Orientation](stage-1-orientation.md) — market prices, market calendar/bid, observation.
2. [Information](stage-2-information.md) — advice, sensors, subscriptions, value of information.
3. [Forecasts](stage-3-forecasts.md) — submit_forecast, calibration, MAE/RMSE/bias.
4. [Marketing plans](stage-4-marketing-plans.md) — record/set/get plan and grading.
5. [Timing](stage-5-timing.md) — report-day opt-in, Night rhythm, seasonal factors.
6. [Execution](stage-6-execution.md) — spot sales, contracts, delivery, elevator settlement.
7. [Profit](stage-7-profit.md) — information spend vs realized price, cash and NAV.

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| PFM-01 | Medium | Horizon-based forecast target day does not roll the year boundary |
| PFM-02 | Medium | Advice/forecast weather reads bypass the regime-aware resolver |
| PFM-03 | Low | Value-of-information legacy coverage scores price forecasts as precipitation |
| PFM-04 | Low | Marketing-plan grade measures intent, not realized price or outcome |
| PFM-05 | Low | Price-forecast replay fallback ignores market-rhythm report steps |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
