# Stage 5 — Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

## What works

- **source-verified** `machineColdExposureLossPct(temperatureC, coldStartRisk)`
  (`machinery.ts:1615-1632`) scales loss with degrees below `2 °C` (severity clamped 0–1) and
  with the cold-start risk, capped at 8 points per night. It is skipped for laid-up/covered,
  out-of-service and dead machines (`machinery-system.ts:2615-2627`).
- **source-verified** exposure applies only to machines in the fuel regime or stamped
  `winterExposureEligible` (`machinery-system.ts:2616-2621`); starting, bought and leased
  machines are stamped eligible (`scenario.ts:606`, `registry/machinery.ts:1173, 1867`), so
  tankless implements do soak.
- **source-verified** the loss is written through `withRecomputedResale` (one condition/resale
  write, `machinery-system.ts:2653-2658`), the persisted `coldStartRiskPct` feeds the
  cold-start alert (`observe-alerts.ts:1668-1677`), and a `MACHINE_COLD_EXPOSURE` notice is
  emitted with `lay_up_machine` as its enabling tool (`machinery-system.ts:2665-2675`;
  `observe-alerts.ts:4426`).
- **source-verified** the same freezing context drives `COLD_WEAR_MULTIPLIER` (`4`) on working
  machines and the cold-risk uplift in breakdown probability
  (`machinery-system.ts:367-373, 423-440`; `machinery.ts:167`), so exposure has three
  consequences: condition, breakdown and wear.

## Gaps

- **source-verified** the annual cap is six charged nights per machine-year
  (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, `machinery.ts:1609`; enforced at
  `machinery-system.ts:2639-2648`). Loss also decays as `1/(1 + 0.25 * exposureCount)`, so
  after about a week the winter is free for an unstored machine. There is no calibration note
  for the cap.
- **source-verified** `coldExposureCount` and the remaining budget are never published to the
  agent (see 01-orientation), so it cannot tell whether a machine is already at the cap.
- **source-verified** the advisory comparator (`machinery.ts:1660-1698`) ignores the cap,
  the decay, `outOfService` and the machine's actual laid-up state; it always reports
  `laidUpLossPct: 0`. Its numbers can differ from the settled loss.
- **source-verified** exposure is gated by the temperature-based `isFreezingSeason` (daily
  mean), while the observation's `freezing` flag uses daily minimum `< 0`
  (`observe-views.ts:2806-2808`), so the displayed state can disagree with the charge.

## Fix

- `machinery.ts#machineColdExposureLossPct` / `machinery-system.ts#applyMachineColdExposure`:
  replace the fixed-night cap with a cumulative exposure budget (freezing-degree-nights) that
  diminishes but never reaches zero, or calibrate the cap explicitly and publish the rationale.
- Publish `coldExposureCount` and remaining nights, and build the comparator from the same
  cap-aware helper.
- Use one freeze predicate across exposure, observation and status.
