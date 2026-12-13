# Findings and fixes - greenhouse-specialty-crop-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 1 - Medium 0 - Low 1

| ID | Rank | Title |
|---|---|---|
| GRH-01 | High | No protected-cultivation enterprise margin or capital-repayment view |
| GRH-06 | Low | Nightly energy and scouting are silently waived when cash is short |

## GRH-01 (High): no protected-cultivation enterprise margin or capital-repayment view

- **Evidence:** source-verified (absence). Exhaustive grep over `src/farmbench/engine`
  finds no `protectedEnterprise`, `greenhouseEnterprise`, `protectedMargin`,
  `greenhouseMargin`, `protectedBudget` or `greenhouseBudget` symbol, and
  `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`) has no
  protected-cultivation lever. Apiary, flower and animal enterprises have budget
  modules; protected cultivation does not.
- **Where:** costs are split across `protected-cultivation.ts#buildProtectedStructure`
  (capital), `greenhouse-climate.ts#advanceGreenhouseNight` (energy/scout/service),
  `transplants.ts#raiseTransplants` (seed), `postharvest.ts#processHarvestLot`
  (labour/utilities), and the sale registry.
- **Why:** a 365-day protected-cultivation agent cannot tell whether structure and line
  capital plus nightly energy are repaid; the observation layer cannot disclose
  margin, payback or a next enabling tool for a losing enterprise.
- **Fix:** add `protectedEnterpriseBudget(state)` and
  `protectedEnterpriseObservation(state)` (e.g. in
  `src/farmbench/engine/protected-cultivation.ts` or a new
  `protected-enterprise.ts`) aggregating structure/line capital, nightly energy,
  scout/service, transplant seed, postharvest labour/utilities, and sale/premium
  revenue by season; publish through `buildObservation` and a `get_profit_levers`
  lever; add a fixed-seed 365-day protected-cultivation reference run.
- **Positive regression:** after one structure night, one postharvest batch and one
  sale, the reported margin equals the summed ledger postings for those accounts and
  the payback line shows capital remaining.
- **Negative regression:** a run with no protected structure reports no protected
  section, and margin is never computed from caller-supplied prices.

## GRH-06 (Low): nightly energy and scouting are silently waived when cash is short

- **Evidence:** source-verified. `chargeGreenhouseEnergy`
  (`src/farmbench/engine/greenhouse-climate.ts`) returns the state unchanged when
  `state.finance.cashCents < energyCents`; `advanceGreenhouseNight` then still updates
  humidity, degree hours and releases. `scoutGreenhouse` charges through the same
  helper and returns `OK` with `costCents: 0` while still consuming the 3-day cooldown
  and setting `stickyCount`.
- **Where:** `greenhouse-climate.ts#chargeGreenhouseEnergy`,
  `#advanceGreenhouseNight`, `#scoutGreenhouse`.
- **Why:** climate control and scouting are free whenever cash is below the fee, with
  no notice or arrears record; the agent cannot tell the service was not billed, and
  a nearly-broke farm keeps heating, disease suppression and scouting.
- **Fix:** make the charge explicit - either post the fee or a bounded arrears entry
  and emit a notice with `enablingTool: borrow_operating_line`, or disable climate
  control for the night when unfunded; for scouting, return `INSUFFICIENT_FUNDS`
  without updating the count/cooldown. Add the outcome to the result data.
- **Positive regression:** with cash below the nightly energy cost, the night emits a
  notice and either books arrears or leaves the climate unchanged; `scout` returns a
  refusal and does not advance `lastScout`.
- **Negative regression:** with sufficient cash, exactly one `utilities`/`cash`
  posting per climate field per night and the scout fee is posted once.

## Prior findings re-checked (resolved)

- **GRH-03 resolved:** `manage_greenhouse action=status` reports
  `diseaseFactor` from `greenhouseDiseaseFactorForDay` with the sticky/degree-hour
  climate state (`src/farmbench/tools/registry/greenhouse.ts`).
- **GRH-05 resolved:** `transplantAlerts` is published by `manage_greenhouse
  action=status` from `src/farmbench/engine/transplants.ts#transplantAlerts`.
