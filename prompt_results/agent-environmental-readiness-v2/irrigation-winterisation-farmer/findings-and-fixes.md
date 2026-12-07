# Findings and fixes

## F-50-M1 — `servicePivot` is not a winterisation action despite being the named close-out

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/water-operations.ts#servicePivot` (`:600-634`)
- Why: `servicePivot` pays `PIVOT_SERVICE_COST_CENTS` (6,000) and raises `pivotUniformityPct` by 8.
  It never writes `winterisedYearIndex` or `winterisedDay`, so the Night burst check
  (`agronomy-field-weather.ts:263-279`) still sees the field as not winterised. Since close-out also
  costs 6,000 c (`water-rights.ts:938`), an agent that services the pivot instead of winterising
  spends the same money and remains exposed to a 65,000 c burst.
- Exact fix: in the `manage_water_ops` handler, when `winterisationStatus(...).overdue` or the
  remaining days are below a small threshold, route the `pivot` action to
  `createWinteriseIrrigationWorkOrder`, or return a warning with `enablingTool: 'winterise_irrigation'`.
  Keep pure pivot service for the uniformity benefit and update its description to say it does not
  winterise.
- Positive regression: an overdue field serviced via the pivot action ends the call winterised (or is
  refused with a pointer), and a subsequent freeze produces no burst.
- Negative regression: a non-overdue field with a clogged pivot still gets +8 uniformity for 6,000 c
  and no winterisation stamp.

## F-50-L1 — A future-year winterisation stamp suppresses the burst check

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/water-rights.ts#winterisationStatus` (`:965-969`)
- Why: `winterised` is true when `winterisedYearIndex > input.yearIndex`. A restored/rolled-back clock
  or a stamp from a later year therefore marks the system winterised even though no close-out happened
  in the current year, quietly disabling the priced incentive.
- Exact fix: require `winterisedYearIndex === input.yearIndex && (winterisedDay ?? 0) <= input.day`,
  and treat any other value as not winterised (optionally clearing the stale stamp).
- Positive regression: a field stamped `yearIndex: 2` evaluated at `yearIndex: 1` reports
  `winterised: false` and can still burst.
- Negative regression: a field stamped earlier in the current year still reports `winterised: true`.
