# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## F17-A (High) — Bearing age exceeds the 365-day scored horizon for four of five crops

- **Evidence class:** source-verified (source arithmetic proves the impossibility)
- **Re-verified: `src/farmbench/engine/perennial-blocks.ts:85-171` (bearing ages apple 4, grape 3, peach 3, cherry 5, strawberry 1), `:863-864` (`age = yearIndex - establishedYearIndex + 1`; `NOT_BEARING` while `age < bearingAgeYears`), `src/farmbench/engine/clock.ts:76-78` (`initialClock` starts at `yearIndex: 0`), and `src/farmbench/engine/state/opening-scenarios.ts:71-81` (the canonical opening keeps that clock). With a 365-day horizon only year 0 is played, so a block established in year 0 has age 1 for the whole scored season. Confirmed unchanged.**
- **File/symbol:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (lines 85-171), `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (lines 863-870)
- **Why:** `bearingAgeYears` is apple 4, grape 3, peach 3, cherry 5 (strawberry 1).
  `harvestBlock` computes `age = clock.yearIndex - block.establishedYearIndex + 1`
  and returns `NOT_BEARING` while `age < bearingAgeYears`. Over a 365-day horizon
  only `yearIndex === 0` is played, so a block established that year always has
  age 1. Apple, grape, peach and cherry can never produce a fruit lot, and
  therefore never reach `sell_perennial_fruit`, in the audited season. The only
  in-window harvest is strawberry. This is a deliberate long-payback design, but it
  leaves the advertised orchard/vineyard persona without a harvestable output for
  the four named crops in-year.
- **Exact fix:** Do not change the horizon. Make the in-year dead end fully explicit
  at commitment: in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
  (`establish_perennial_block` dry-run/result), return `firstHarvestYearIndex:
  clock.yearIndex + profile.bearingAgeYears - 1` and a `withinHorizon: false`
  flag for any block whose first bearing year exceeds the scored year, and in
  `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` raise severity to
  `high` (not `medium`) when `yearsToBearing > 0 && withinHorizon === false`.
  Keep the strawberry profile as the documented in-window alternative.
- **Improved fix:** The disclosure half is already largely implemented: `get_perennial_profiles` publishes `noMonetizationPath: profile.bearingAgeYears > 1` and `inHorizonSaleOutlet` (`src/farmbench/tools/registry/perennial-blocks.ts:495-497`), and `get_perennial_status` publishes `paybackBeyondHorizon` plus a warning (`:556-572`). `establish_perennial_block` already accepts `dry_run` through the shared `withDryRunEntries` wrapper (`src/farmbench/tools/registry.ts:590-594`, `src/farmbench/tools/dry-run.ts:59-68`), so an agent can preview the cost today. What is missing is the per-block `firstHarvestYearIndex`/`withinHorizon` in the establishment result; derive it from one shared helper used by profiles, status and the establish result rather than duplicating the formula. Do **not** raise `perennialPaybackAlerts` to `high`: the alert is re-emitted every day of the season (`src/farmbench/engine/observe-alerts.ts:1007-1034`), and a High alert would sit beside the frost/disease High alerts (`src/farmbench/engine/perennial-blocks.ts:1457-1493`) without adding information the profiles/status already give. Prefer keeping `medium` and adding `data: { firstHarvestYearIndex, withinHorizon }` so the alert is machine-actionable.
- **Positive regression:** establish an apple block in year 0; the establishment
  result and `get_perennial_status` both report `firstHarvestYearIndex: 3`,
  `withinHorizon: false`, and a High payback alert.
- **Negative regression:** establish a strawberry block in year 0; the result
  reports `withinHorizon: true`, no High payback alert, and `harvest_perennial_block`
  succeeds in the same year.

## Resolved / not reproducible

- **F17-02 (advisory yield history):** `record_block_yield` now validates a finite
  `yieldScore` in [0,1] and marks caller observations `advisory`, excluded from the
  biennial mean (`recordBlockYield`, lines 560+). Confirmed in source.

## New findings (enhancement pass)

## NEW-01 (Low) — Status warning labels realizable-minus-salvage as "realizable value minus establishment cost"

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status` (`:548-555`, warning at `:570`).
- **Why:** `costVsRealizableValue = acres * yieldLbPerAcreAtBearing * priceCentsPerLb - salvageValueCents`, i.e. gross realizable value minus the structure's current **resale/salvage** value. The warning text says "realizable value minus establishment cost is <n> cents", which is a different number: after nightly wear drives salvage below undepreciated establishment cost, the published figure is less negative (looks better) than the true establishment payback. The same figure also feeds `paybackBeyondHorizon`'s second clause (`:556-558`), so the flag's meaning shifts with depreciation: as wear lowers salvage, the figure rises and a block can escape the beyond-horizon flag while its gross realizable value is still below undepreciated establishment cost.
- **Exact fix:** compute the warning figure as `realizableValueCents - establishmentCostCents` (or rename the field to `realizableMinusSalvageCents` and change the message), and keep the salvage comparison in a separately named field; use each in the clause that matches its meaning.
- **Positive regression:** establish an apple block, force structure wear to halve resale value, and assert the warning figure equals realizable minus undepreciated establishment cost and is unchanged by wear.
- **Negative regression:** a strawberry block whose gross realizable value exceeds establishment cost emits no payback warning.

## NEW-02 (Low) — `perennialBlockView.nextTool` recommends harvest for juvenile blocks

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`:1348-1366`), consumed by field status/observation.
- **Why:** `nextTool` returns `harvest_perennial_block` whenever prune and thin are stamped, without checking `yearsToBearing` or whether the harvest window is open. A new apple block (age 1, bearing 4) that pruned and thinned is told to harvest, and `harvestBlock` always answers `NOT_BEARING` (`:863-864`). That is a misleading next-step hint and wasted dispatcher round-trips.
- **Exact fix:** return `harvest_perennial_block` only when `yearsToBearing === 0` and the year has no real harvest record; otherwise return `null` or a `wait` hint with `yearsToBearing`, and disclose `nextOpenYearIndex`.
- **Positive regression:** a year-0 apple block that pruned and thinned reports no harvest hint and reports `yearsToBearing: 3`.
- **Negative regression:** a bearing strawberry block with no harvest record still reports `harvest_perennial_block`.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F17-A | Confirmed (High; source-verified) - fix assessed as Needs improvement (disclosure partly implemented; alert severity change discouraged) |
| F17-02 | Confirmed resolved (was already under "Resolved / not reproducible") |
| NEW-01 | New (Low, source-verified) |
| NEW-02 | New (Low, source-verified) |

Counts: confirmed 1, corrected 0, invalidated 0, new 2. Runtime not re-probed.
