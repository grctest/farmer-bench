# Acreage tolerance

Design: `lat.md/information-programs.md#Programs` - acreage reports are spot-checked by
`acreageSpotCheck` against `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, and a rejected check posts
nothing.

## Source evidence

- `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`src/farmbench/engine/programs.ts:923`).
- `acreageSpotCheck` (`programs.ts:1748-1796`): requires positive filed acres and
  non-negative planted acres; with zero planted evidence it fails
  (`PLANTED_ACRES_MISMATCH`); otherwise computes
  `variancePct = |filed - planted| / planted * 100` and passes only at
  `variancePct <= tolerancePct`, with `FILED_EXCEEDS_PLANTED` for over-filing.
- `postFsaArcPlc` (`programs.ts:1556-1613`) runs it at Night before any payment and
  writes one `FSA_SPOT_CHECK` notice per crop-year on failure.
- `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1931-2040`) accepts any
  positive caller acres for the current year before the day-137 deadline; the spot check
  is the enforcement point, not the filing tool.

## Runtime probe (seed 1, play CLI)

| Filed acres | Evidence | Result |
|---|---|---|
| 10,000 | 20 (base acres, no standing crop) | `ACREAGE_SPOT_CHECK_FAILED`, `FILED_EXCEEDS_PLANTED`, variance 49,900% |
| 20 | 20 (base acres, no standing crop) | `passed: true`, variance 0% |

## Result

PASS on the tolerance rule: inflated acreage is rejected. The second row is the
weakness recorded as AP-4 - matching the base-acre fallback passes without a crop.
