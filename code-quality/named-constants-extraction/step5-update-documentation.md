# Step 5 — Update documentation (proposed backlinks)

Step 5 of the extraction loop: add a `// @lat:` backlink or a narrow
`src/foo.ts#CONSTANT` section link where a constant becomes an architectural
anchor. Per the ANALYSIS ONLY banner, these are proposed documentation edits;
`lat.md/` and source files were not touched.

## Existing backlink coverage (verified in source)

- `core/calendar.ts:1` `// @lat: [[core-primitives#Core primitives#Calendar]]`
  and `:38` `[[simulation#Simulation core#Absolute day and horizons]]`.
- `engine/tick.ts:13-14` `[[design-decisions#Design decisions#Comparability
  contracts]]`, `[[simulation#Simulation core#Tick ordering]]`, plus
  `:63-65` architecture/navigation links; `CANONICAL_SYSTEM_ORDER` is already
  an anchor in `lat.md/design-decisions` and `lat.md/simulation`.
- `engine/clock.ts:6` `// @lat: [[simulation#Simulation core#Phase clock]]`.
- `engine/finance-system.ts:72-73` `[[design-decisions#Design decisions#Hash
  order]]`, `[[finance#Finance and capital#Night settlement]]`.
- `core/rng.ts:4-5`, `core/errors.ts:1`, `tools/tool-codes.ts:20-21` already
  backlink their concept sections.
- `engine/spatial/grid-tick.ts:108` `[[spatial-realism#Spatial realism#Grid
  snapshots]]`.

These satisfy step 5 already; no new backlink is required for F-08 anchors.

## Proposed backlinks / links for the new anchors

| Constant (file) | Proposed doc treatment | Rationale |
|---|---|---|
| `GRID_TICKS_PER_YEAR` alias (`engine/spatial/grid-tick.ts:110`) | Enrich the existing `// @lat:` at `:108` to also name the alias, e.g. add a narrow `[[src/farmbench/engine/spatial/grid-tick.ts#GRID_TICKS_PER_YEAR]]` reference in `lat.md/spatial-internals#Level of detail`. | Makes the single-value alias discoverable from the LOD section that consumes it. |
| `MITE_HEALTH_DEBIT_THRESHOLD`, `MITE_TREATMENT_ALERT_THRESHOLD` / `WINTER_RISK_MITE_THRESHOLD`, `MITE_ALERT_HIGH_SEVERITY_THRESHOLD` (`engine/bees.ts`) | Add `// @lat: [[environmental-systems#Environmental systems#Environmental readiness integration]]` near the new constant block; add narrow `[[src/farmbench/engine/bees.ts#<CONST>]]` links in `lat.md/environmental-systems` where apiary thresholds are described. | The doc already describes apiary settlement as live; source-level anchors make the provisional thresholds traceable. |
| `CREDIT_RATING_CUTOFFS` (`engine/credit.ts`) | Add `// @lat: [[finance#Finance and capital#Credit and debt]]` next to the record; add `[[src/farmbench/engine/credit.ts#ratingFromSignals]]` in `lat.md/finance#Credit and debt` (it already links other `credit.ts` symbols). | Distinguishes the provisional four-tier cutoffs from `calibrated-finance.ts#CALIBRATED_LENDERS`. |
| `AXIAL_TILT_DEGREES`, `SPRING_EQUINOX_DAY_OFFSET`, `HOURS_PER_DAY`, `DAYS_PER_WEEK` (`core/calendar.ts`) | Add narrow `[[src/farmbench/core/calendar.ts#daylightHoursForRunDay]]` / `#weekdayForRunDay` references in `lat.md/core-primitives#Calendar`, which already links `#DAYS_PER_CROP_YEAR` and `#daylightHoursForRunDay`. | Documents the frozen astronomy constants as part of the calendar anchor without expanding the prose. |
| `CONVECTIVE_CELL_HALF_EXTENT_M`, `MIN_CLEAR_SKY_SOLAR_MJ` (`engine/weather.ts`) | Add narrow links in `lat.md/weather#Daily weather`, which already cites `dailyWeather` and `AMES_ANCHOR`. | Keeps the hashed weather path's magic inputs traceable. |

## Documentation rules to respect when implementing

- One `// @lat:` comment per new anchor, placed next to the constant (not a
  file-top dump); backlinks must resolve to an existing section id.
- Leading paragraphs of any edited `lat.md/` section must stay ≤250 chars and
  the section must keep its overview (`lat check` enforces both).
- Keep `lat.md/` a snapshot of implemented state: do not add proposal-only
  sections. Add a backlink only in the same change that lands the constant.
- Where prose names a symbol, link the narrowest supported symbol
  (`src/foo.ts#CONSTANT`) rather than a whole file.

## Baseline note

`lat check` already fails in this provided environment with no detailed
diagnostic exposed (see `step6-validation.md`); since this audit made no
`lat.md/` edits, that failure is pre-existing and not attributable to the
proposed links above.
