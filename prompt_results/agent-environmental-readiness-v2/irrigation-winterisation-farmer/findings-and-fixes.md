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
- Re-verified: `servicePivot` pays `PIVOT_SERVICE_COST_CENTS` and only writes `pivotUniformityPct`
  (`src/farmbench/engine/water-operations.ts:600-634`); the Night burst check reads
  `winterisationStatus` from persisted stamps (`src/farmbench/engine/agronomy-field-weather.ts:253-279`);
  `WINTERISATION_COST_CENTS = 6_000` (`water-rights.ts:938`) (source-verified). The `pivot` action at
  `tools/registry/water-operations.ts:209-223` forwards here with no deadline awareness.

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
- Re-verified: `winterisationStatus` accepts `winterisedYearIndex > input.yearIndex` as winterised
  (`src/farmbench/engine/water-rights.ts:965-969`) (source-verified).

## New findings (enhancement pass)

## NEW-01 - `servicePivot` on a field with no pivot creates irrigation state and winterisation liability

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/water-operations.ts#servicePivot` (`:600-634`); `src/farmbench/engine/water-rights.ts#hasIrrigationSystem` (`:1114-1128`); `src/farmbench/engine/agronomy-field-weather.ts:253-279`; `src/farmbench/tools/registry/water-operations.ts:209-223`
- Why: `servicePivot` does not check that the field has an irrigation system. It reads `field.pivotUniformityPct ?? 70`, charges 6,000 c and writes `pivotUniformityPct` back. `hasIrrigationSystem` returns true whenever `pivotUniformityPct !== undefined`, so servicing a dryland field silently makes it count as irrigated: the Night burst check then applies to it, and an overdue un-winterised field can be billed 65,000 c for a burst pipe it never had. The agent pays 6,000 c to acquire a liability.
- Exact fix: in `servicePivot`, require an existing irrigation system (water right, well, or an already-tracked pivot) and return `NOT_FOUND` with `enablingTool` for installing irrigation otherwise; alternatively, only accept the action on fields with `pivotUniformityPct !== undefined`. Keep `hasIrrigationSystem` as the shared test rather than duplicating it.
- Positive regression: servicing a dryland field is refused and leaves cash, `pivotUniformityPct` and winterisation liability unchanged.
- Negative regression: servicing a field that already has a pivot still charges 6,000 c and raises uniformity by 8.

## Enhancement pass summary

- `F-50-M1` - Confirmed (Medium). Re-derived at `water-operations.ts:600-634`, `registry/water-operations.ts:209-223`, `agronomy-field-weather.ts:253-279`.
- `F-50-L1` - Confirmed (Low). Re-derived at `water-rights.ts:965-969`.
- `NEW-01` - New (Medium): dryland pivot service manufactures irrigation state and burst liability.
- Proposed fixes: `F-50-M1` and `F-50-L1` fixes are valid as written; `NEW-01` should be fixed in `servicePivot` itself so the `manage_water_ops` route cannot bypass it. No collision with another assigned report in this batch.
- Runtime: not re-probed (no dispatcher probe authorized).
- Counts: **2 confirmed, 0 corrected, 0 invalidated, 1 new**.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-50-M1 | Medium | OPEN | `src/farmbench/engine/water-operations.ts:600-634` still only writes `pivotUniformityPct`, and the route at `tools/registry/water-operations.ts:209-223` has no deadline awareness or warning; no register fix. |
| F-50-L1 | Low | OPEN | `src/farmbench/engine/water-rights.ts:965-969` still accepts `winterisedYearIndex > yearIndex` as winterised; no register fix. |
| NEW-01 | Medium | OPEN | `servicePivot` (`water-operations.ts:600-634`) still writes `pivotUniformityPct` without checking `hasIrrigationSystem` (`water-rights.ts:1114-1128`), which then makes `agronomy-field-weather.ts:253-261` treat the dryland field as irrigated; no register fix. |
<!-- closure-pass:end -->
