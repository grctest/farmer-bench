# Stage 5 — Multi-year maturation and the bearing gate

## Scope

Verify `harvestBlock` returns `NOT_BEARING` while
`clock.yearIndex − establishedYearIndex + 1 < bearingAgeYears` (1 for
strawberry), and that 365-day horizon honesty is preserved. For `strawberry`:
a one-year gate that permits an in-year harvest, but
`FAST_BEARING_PERENNIAL_PROVISIONAL` marks its yield and price unverified.

## Design intent (docs)

`lat.md/crops.md` L146–152: `harvestBlock` rejects harvest on the establishment
day, so a same-day strawberry block cannot create a saleable crop;
`perennialBlockView` states `yearsToBearing` against `horizonYears`; the
strawberry yield/price band is a tagged estimate registered in
`PROVISIONAL_REGISTER`/`SOURCE_REGISTER`. `PERENNIAL_RUN_HORIZON_YEARS` is
derived from the 365-day calendar.

## Trace

- **Horizon:** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR /
  365) = 1` (`perennial-blocks.ts` L109; `core/calendar.ts` L6).
- **Tool surface:** `harvest_perennial_block` (order 150.5, phase `M/A/E`),
  registry `perennial-blocks.ts` L361–448.
- **Handler:** performs a frost gate via `frostHarvestGateForField(blockField,
  dailyWeather(seed, clock.day).tMinC)` (L407–435) then calls
  `harvestBlock(state, fieldId, state.clock, seed)` (L436).
- **Bearing gate:** `age = clock.yearIndex − block.establishedYearIndex + 1`;
  if `age < profile.bearingAgeYears` → `NOT_BEARING` (L979–980). Same-year
  establishment: if `clock.yearIndex === block.establishedYearIndex &&
  clock.day <= block.establishedDay` → `NOT_BEARING` (L981–986). For
  strawberry (`bearingAgeYears: 1`) the age gate passes in year 0, but the
  same-day guard still blocks a day-1 harvest until day 2.
- **Second harvest guard:** field-level
  `lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED`
  (L973–978); yield-history guard L989–998; duplicate lot id →
  `DUPLICATE_LOT` (L999–1002).
- **Other profiles:** apple 4, grape 3, peach 3, cherry 5 → cannot bear in a
  1-year run; `perennialBlockView` exposes `yearsToBearing`,
  `bearsWithinHorizon`, `paybackBeyondHorizon` so a non-bearing block is
  reported as a capital/NAV play (L1608–1668).
- **Provisional marker on strawberry:**
  `FAST_BEARING_PERENNIAL_PROVISIONAL` (L205–213) sets `provisional: true`
  and `provisionalConstantId: 'perennial-fast-bearing-yield-price'` on the
  harvest data/lot (L1053–1115) and on the profile/status/view; a 50% haircut
  from `SOURCE_REGISTER.tolerancePct` is applied at harvest (L216–229,
  L1054–1061). Registered in `catalog/provisional.ts` L954–962 and
  `catalog/source-register.ts` L1431–1446.
- **Persisted state / invariants:** `lastPerennialHarvestYearIndex` on
  `FieldState` (module augmentation L79–84); `PerennialBlockState` validation in
  `invariants-extra.ts` L582–598.
- **Observation:** `perennialBlockView` fields; `perennialPaybackAlerts`
  (`observe-alerts.ts` L1343) emits `perennial:<fieldId>:payback` when
  `yearsToBearing > 0` or `realizableCents <= establishmentCents`.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Horizon derived = 1 crop year | L109; calendar L6 | source-verified |
| `NOT_BEARING` while age < bearingAgeYears | L979–980 | source-verified |
| Same-day harvest blocked | L981–986 | source-verified |
| Strawberry bearingAge 1 → in-year harvest after day 1 | profile L189; L979–986 | source-verified |
| Once-per-year harvest guard, incl. field-level | L973–978, L989–998 | source-verified |
| Provisional tag + 50% haircut at harvest | L205–229, L1053–1115 | source-verified |
| Provisional registered in provisional/source registers | `catalog/provisional.ts` L954–962; `source-register.ts` L1431–1446 | source-verified |
| Horizon honesty fields exposed | L1608–1668; `observe-alerts.ts` L1343 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS once the block is established.
- Executed: PASS — synchronous harvest; guards.
- Effective: PASS — age gate enforced; provisional haircut consumes persisted registration.
- Observable: PASS — bearing/year/horizon fields + payback alert.
- Settled/durable: PASS — `lastPerennialHarvestYearIndex` persists.

## Outcome

**Functional** for the bearing gate and horizon honesty. The provisional
yield/price band remains an active unverified marker (ST-01, advisory caveat,
not a defect). Evidence class: `source-verified`. Runtime: not re-probed.

