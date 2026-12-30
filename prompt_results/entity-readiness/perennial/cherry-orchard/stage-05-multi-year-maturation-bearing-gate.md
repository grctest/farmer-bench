# Stage 05 — Multi-year maturation and the bearing gate

**Stage verdict:** correct by design; single-season monetization impossible and
honestly disclosed (CH-01 caveat). Source-verified; runtime not probed.

## Gate arithmetic

`harvestBlock` (`src/farmbench/engine/perennial-blocks.ts`) computes

```
age = clock.yearIndex - block.establishedYearIndex + 1
if (age < profile.bearingAgeYears) return { ok: false, code: 'NOT_BEARING' }
```

For cherry (`bearingAgeYears = 5`):

- Establishment in crop year 0 → `yearIndex = 0` for the whole 365-day run →
  `age = 1 < 5` at every tick → **`harvest_perennial_block` always returns
  `NOT_BEARING` inside a single 365-day run**.
- First admissible harvest is `yearIndex = 4` → crop day 1,461 onward
  (five crop years after the establishment year).
- The establishment-day guard in `harvestBlock`
  (`yearIndex === establishedYearIndex && day <= establishedDay`) is unreachable
  for cherry because the age gate already fails, but is required for the
  one-year-bearing strawberry profile.

## Horizon honesty

| Surface | Field | Value for a fresh cherry block |
|---|---|---|
| `perennialBlockView` | `yearsToBearing` | 4 (after age 1) |
| `perennialBlockView` | `horizonYears` (`PERENNIAL_RUN_HORIZON_YEARS`) | 1 |
| `perennialBlockView` | `bearsWithinHorizon` | false |
| `perennialBlockView` | `paybackYears` / `paybackBeyondHorizon` | 3 / true |
| `perennialBlockView` | `nextHarvestYearIndex` | establishedYearIndex + 4 |
| `get_perennial_status` | `paybackBeyondHorizon` + `warning` | true / "Not bearing … cannot repay within the 365-day scored year" |
| `get_perennial_profiles` | `noMonetizationPath` / `inHorizonSaleOutlet` | true / null |
| `perennialPaybackAlerts` | `perennial:<fieldId>:payback` | medium, `basis: 'advisory-projection'` |

`PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` is 1.
The horizon is a fixed 365-day product decision (CHANGELOG line 185), not a
per-run configuration; a 730-day run still reports a one-year horizon (CH-14
family, Low).

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Bearing gate | `harvestBlock` | `NOT_BEARING` while `yearIndex − establishedYearIndex + 1 < 5` | source-verified |
| Establishment-day guard | `harvestBlock` | refuses same-day harvest (irrelevant for cherry) | source-verified |
| Horizon constant | `PERENNIAL_RUN_HORIZON_YEARS` | `ceil(365/365) = 1` | source-verified |
| Block view | `perennialBlockView` | `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `paybackBeyondHorizon` | source-verified |
| Status tool | `get_perennial_status` | `paybackBeyondHorizon` and warning | source-verified |
| Profiles tool | `get_perennial_profiles` | `noMonetizationPath: true`, `inHorizonSaleOutlet: null` | source-verified |
| Payback alert | `perennialPaybackAlerts` | advisory alert survives observation | source-verified |

## Caveat CH-01

The five-year gate is the longest bearing horizon in the ridge and guarantees
that no cherry sale can occur in a single 365-day run. The system reports that
honestly rather than manufacturing a fake harvest. No code defect is recorded.
