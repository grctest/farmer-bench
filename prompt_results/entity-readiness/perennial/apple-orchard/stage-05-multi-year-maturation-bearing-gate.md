# Stage 5 — Multi-year maturation and the bearing gate

## Scope

Verify `harvestBlock` returns `NOT_BEARING` while
`clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (4 for apple),
and that a block that cannot bear inside one run is reported as a capital/NAV
play rather than a fake harvest.

## Design intent (docs)

`lat.md/crops.md` L144–148: `get_perennial_status` reports years to bearing and
flags blocks whose payback exceeds the 365-day scored horizon;
`perennialBlockView` publishes `yearsToBearing` against `horizonYears`
(`bearsWithinHorizon`).

## Trace

- **Gate:** `harvestBlock`
  (`src/farmbench/engine/perennial-blocks.ts` L961–1121):
  `age = clock.yearIndex − block.establishedYearIndex + 1` (L978);
  `if (age < profile.bearingAgeYears) return NOT_BEARING` (L979–980).
  For apple `bearingAgeYears = 4`, so a block established in year 0 first passes
  the age gate in year 3 (fourth crop year).
- **Same-day gate:** additionally rejects when
  `clock.yearIndex === block.establishedYearIndex && clock.day <= establishedDay`
  (L981–986) — relevant to the one-year strawberry profile, not apple.
- **Horizon derivation:** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(365 / 365) = 1`
  (L109, `DAYS_PER_CROP_YEAR = 365` in `core/calendar.ts` L6).
- **Status disclosure:** `perennialBlockView` L1561–1567 computes
  `yearsToBearing = max(0, bearingAgeYears − ageYears)`,
  `bearsWithinHorizon = yearsToBearing <= horizonYears`, `nextHarvestYearIndex`,
  `paybackBeyondHorizon`, and `nextTool`; `get_perennial_status` reports
  `yearsToBearing`, `paybackBeyondHorizon`, `warning`, and `horizonWarning`
  (registry L665–729); `get_perennial_profiles` returns
  `noMonetizationPath: bearingAgeYears > 1` and `inHorizonSaleOutlet: null` for
  apple (registry L621–628).
- **Alert:** `perennialPaybackAlerts` (`src/farmbench/engine/observe-alerts.ts`
  L1343–1387) emits `perennial:<fieldId>:payback` when bearing is beyond the
  run horizon, with `basis: 'advisory-projection'`, `settlementInput: false`,
  and message "run horizon 1 year(s) (horizon ends before bearing)".
- **Horizon arithmetic (source proof):** a 365-day run starting at
  `yearIndex 0, day 1` ends before `yearIndex 3`; apple's first admissible
  harvest year is `establishedYearIndex + bearingAgeYears − 1 = 3`. Therefore
  no apple harvest, lot, or fruit sale can occur inside one 365-day run. This is
  an impossibility derived from source, not a runtime success claim.
- **Failure safety:** `NOT_BEARING` is returned before any inventory/lot is
  created and before the harvest-year mark; the tool passes the code through
  (registry L440–447).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Age gate uses `yearIndex − establishedYearIndex + 1 < 4` | `perennial-blocks.ts` L978–980; profile L120 | source-verified |
| `NOT_BEARING` before any lot creation | L961–1121 ordering | source-verified |
| Horizon is one year | L109; `calendar.ts` L6 | source-verified |
| `bearsWithinHorizon`/status disclosure | L1561–1567; registry L665–729 | source-verified |
| Payback alert discloses beyond-horizon | `observe-alerts.ts` L1343–1387 | source-verified |
| No apple sale within 365 days (source proof) | arithmetic over L978–980, L109 | source-verified |

## Gate checklist

- Exposed: PASS (`harvest_perennial_block` M/A/E, `get_perennial_status` `*`).
- Reachable: PASS (age gate is the only blocker).
- Executed: PASS — state-based gate.
- Effective: PASS — no fake harvest; capital/NAV status is surfaced honestly.
- Observable: PASS.
- Settled: PASS — rejected harvest mints nothing.

## Outcome

**Functional (by design)**. The multi-year gate is the intended behaviour and
is honestly disclosed; it is not a defect. It does mean the apple block is a
capital/NAV play over a single 365-day run, which the horizon flags state
explicitly.

Evidence class: `source-verified`. Runtime: not re-probed.

