# Stage 1 - Orientation: system presence, winterisation status, deadline

## What works (source-verified)

- The observation carries a `winterisation` block with `deadlineDay` (280), `dueCount` (fields
  overdue), `burstCostEstimateCents` (65,000), a field-local `forecastMinC`, `freezeRiskTonight`,
  and an explicit `basis`/`settlementInput: false` marker for the forecast
  (`src/farmbench/engine/observe-views.ts`, `winterisationFreezeForecast`).
- Per-field status is published with `winterised`, `overdue`, `dueDay`, `burstActive`,
  `burstUntilDay` and the right `enablingTool` (`repair_burst_pipe` when burst, else
  `winterise_irrigation` when not winterised) in `get_water_status`
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`).
- Alerts name the deadline and the fix: "irrigation is not winterised past day 280: burst pipes
  will be billed; call winterise_irrigation" with the enabling tool
  (`src/farmbench/engine/observe-alerts.ts`).
- System presence is well-defined: `hasIrrigationSignal` counts a `WR-<field>` right, a
  `WELL-<field>` well or a tracked pivot uniformity (`water-rights.ts#hasIrrigationSystem`), and
  the id helpers are the same ones the rights tools write (`WR-${fieldId}`, `WELL-${fieldId}`).

## What is broken or missing

- The observation forecast is advisory (`settlementInput: false`) while the burst itself uses
  the settled field weather at Night; an agent cannot see the exact settled freeze that will
  trigger the bill, only a forecast.
- `burstCostEstimateCents` is a flat constant, not a quote for the field's system size or type.
- No observation of whether a burst has already happened this year (the once-per-year cap that
  makes the field immune afterwards is invisible).

## How to fix

1. Publish the settled nightly tMinC and the exact burst predicate in the status readout.
2. Quote repair from system size/type instead of the flat constant.
3. Show `burstsThisYear` / `winterisationRemaining` so the cap is visible.
