# Stage 5 — Multi-year maturation and the bearing gate

## Scope

Verify `harvestBlock` returns `NOT_BEARING` while
`clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (3 for `grape`),
and that the 365-day horizon honesty is preserved: a `grape` block cannot sell
fruit inside a single 365-day run and must read as a capital/NAV play.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Age gate `age < bearingAgeYears` → `NOT_BEARING` | pass | source-verified | `harvestBlock` (961-1000) lines 984-986 |
| `grape.bearingAgeYears = 3` | pass | source-verified | `PERENNIAL_PROFILES.grape` (130-146) |
| Establishment-day guard | pass | source-verified | `harvestBlock` 987-992: `yearIndex === establishedYearIndex && day <= establishedDay` → `NOT_BEARING` |
| One 365-day run keeps `yearIndex = 0` | pass | source-verified | `core/calendar.ts:82-96` (`yearIndex = floor(daysElapsed/365)`); scenario `crops-only-year` `days: 365` (`scenario-library.ts:79`) |
| Therefore no grape harvest is reachable in 365 days | pass | source-verified | age at year 0 = `0 − establishedYearIndex + 1 = 1 < 3` (established in year 0) |
| `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1` | pass | source-verified | `perennial-blocks.ts:109` |
| Block card discloses the horizon gap | pass | source-verified | `perennialBlockView` 1608-1620 (`horizonYears`, `bearsWithinHorizon`, `yearsToBearing`, `nextHarvestYearIndex`) |
| `get_perennial_profiles` pre-commits `noMonetizationPath` / `inHorizonSaleOutlet: null` for grape | pass | source-verified | registry `:604-625` |
| `get_perennial_status` warns when payback is beyond horizon | pass | source-verified | registry `:700-720` (`beyondHorizon`, `warning`) |
| Harvest restricted to the harvest window | n/a (documented design: no annual window, only age gate) | source-verified | `harvestBlock` has no calendar window |
| Multi-year run can reach bearing (horizonDays ≥ 1095) | possible, not probed | source-verified | `runner/results.ts:182` `horizonDays` max 3650; `scenario-library.ts` only defines 365-day scenarios |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:363-450`), phase `M/A/E`, required `fieldId|field_id`. |
| Registration | order 150.5; `REQUIRED_TOOL_ARGS` (`tools/registry.ts:610`). |
| Availability predicate | phase `M/A/E`; no state predicate, so the tool is offered to a juvenile block and the gate is a domain rejection. |
| Handler | owner-hour gate (`harvest = 3`), frost gate via `frostHarvestGateForField` (registry 407-430), then `harvestBlock`. |
| Engine mutation | Returns `{ ok:false, code:'NOT_BEARING' }` before any state copy — no lot, no yield record, no `lastPerennialHarvestYearIndex`. |
| Scheduler / Night | None. |
| Persisted state + invariants | `PerennialBlockState.establishedYearIndex` (immune to removal because the field harvest/removal guards persist on `FieldState`). |
| Observation / alert | Field view: `yearsToBearing`, `bearsWithinHorizon: false`, `nextHarvestYearIndex = establishedYearIndex + 2`. `perennialPaybackAlerts` (`observe-alerts.ts:1343`) states `bears in N year(s), run horizon 1 year(s) (horizon ends before bearing)`. |
| Ledger / NAV settlement | No cash while juvenile; the establishment structure remains in NAV (stage 9). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `#perennialBlockView`, `#PERENNIAL_RUN_HORIZON_YEARS`, `#perennialPaybackAlerts`. |
| Evidence class | source-verified |

## Horizon arithmetic (source-verified, impossible in-year)

- At establishment (year 0): `age = 1 < 3` → `NOT_BEARING`.
- Year 0 is the whole of a 365-day run (`yearIndex` never increments because
  `daysElapsed` stays < 365 for `day` 1..365).
- First bearing year is `yearIndex = 2` (age 3), i.e. absolute day ≥ 731.
- Therefore `harvest_perennial_block` yields `NOT_BEARING` on every call inside a
  365-day run, and `sell_perennial_fruit` has no fruit lot to settle: a grape
  vineyard is a **capital/NAV play**, not a season trade.

## Verdict

**Partially functional** — by design. The gate is correctly enforced and honestly
disclosed; the effective in-year loop is intentionally impossible inside a single
365-day run (and no runtime probe confirmed multi-year behaviour).

Finding: none for the gate itself. F-2 (invariant pairing) and F-4 (type drift)
are logged where they arise.
