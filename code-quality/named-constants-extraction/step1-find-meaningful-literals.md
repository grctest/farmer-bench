# Step 1 — Find meaningful literals

Step 1 of the extraction loop: flag numeric and string literals used in
comparisons, thresholds, tolerances, windows, units, and result-code strings.
This is an inventory; propose nothing here that §2 cannot give an owner.

## Method

Read the non-test `lat.md/` docs first (especially `design-decisions.md`,
`core-primitives.md`, `catalog-domains.md`, `catalog-loaders.md`,
`error-model.md`), plus `README.md` and `CONTRIBUTING.md`, then grepped
`src/farmbench/**/*.ts` for bare literals in guarding/comparison positions and
traced each candidate to its module. Every candidate below was opened in
source; line numbers are from the provided working tree (files carry CRLF).

## Inventory — frozen calendar / tick literals (→ F-01, F-02)

A grep for `365` and `1460` across `src/farmbench` returned 100+ and 8 matches
respectively. The owner is `core/calendar.ts:4,6,8`
(`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`,
`TICKS_PER_CROP_YEAR = 1460`). Re-inlined sites:

- `core/calendar.ts:127,136,137,183,185` (same file as the owner).
- `engine/weather.ts:263` uses the owner, but `:304,305,406,407,442,444,479,480,595,596,853,1137,1138,1240` re-inline `365` — a same-file inconsistency.
- `engine/workforce.ts:284,291,337,341`; `engine/wildlife.ts:29,59,90,152,227,295,430`; `engine/water-rights.ts:571`; `engine/compliance.ts:171,194,631,632`; `engine/weather-compound-disasters.ts:175,176,203,204`; `catalog/varieties.ts:197,199`; `tools/registry-work-order-planting.ts:261,345,587`; `tools/registry/herd-work.ts:37`; `tools/registry/machinery.ts:381,384,385,414,415,749,750,791,792,1023,1028,1033,1038,1045`.
- `engine/events.ts:135,253` (`1/1460`); `engine/input-market.ts:829,865` (`1460` and `* 4`); `runner/dispatcher-scripted.ts:46` (`years * 1460`); `catalog/schemas.ts:550` (`maximum: 1460`).
- Runner/horizon defaults: `runner/personas.ts:355`, `runner/lifecycle-drivers.ts:649,778,790,814,832,966,1070,1141,1332`, `runner/scripted.ts:293`, `runner/scenario-library.ts:76–252` (19 sites), `runner/detection-sweep.ts:100`, `validity/baselines.ts:211`.
- Duplicate named owner: `engine/spatial/grid-tick.ts:110` `GRID_TICKS_PER_YEAR = 1460`.

## Inventory — absolute-day coordinates (→ F-03)

- Zero-based re-derivation of `yearIndex * DAYS_PER_CROP_YEAR + day - 1`:
  `engine/compliance.ts:631-632`, `engine/observe-alerts.ts:101,290,302`,
  `tools/registry/observe.ts:181,222,223`, `engine/financial-report.ts:89,161`.
- One-based form `yearIndex * 365 + day`: `engine/workforce.ts:284,291,337,341`,
  `engine/water-rights.ts:569-572` (local `absoluteDay` helper),
  `tools/registry/herd-work.ts:37`.
- Canonical helper: `core/calendar.ts:45` `absoluteRunDay`.

## Inventory — domain thresholds / tolerances (→ F-04–F-07)

- Apiary: `engine/bees.ts:148` vs `:653` (`0.25`); `:657` text "50% damage gate" vs `:300` (`0.5`); `:658` (`0.4`); `:653` (`0.7` season); `:301-302` (`-5`/`+1` health).
- Credit: `engine/credit.ts:319,323,324,325,326` (`0.65, 0.5, 0.45, 1, 1.5, 0.85, 0.3`).
- Calendar/weather physics: `core/calendar.ts:23,113,126,127,130,131` (`42`, `7` twice on `:113`, `23.44, 81, -1/1, 24`); `engine/weather.ts:281,283,295,297` (`10_000, 8, 12, 2`), `:291` already named `CLOUD_FACTOR_MEAN`.
- Further families: `engine/apiary-quality.ts:88,95,221-232,380-383,516`; `engine/application-constraints.ts:874-875,911`.
- A broad grep found ~190 decimal comparisons in `engine/**` alone (e.g. `credit.ts:319`, `crop-quality.ts:118,266`, `grazing.ts:382`, `labour-ramp.ts:22`); these are logged as candidates but not proposed as fixes without per-value owner verification, per the scope guardrail.

## Inventory — result-code strings (→ F-08, no change)

`core/errors.ts#ERROR_CODES` (`:14-54`) and `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` (`:23-34`) already name the code sets; no un-named result-code literal was found in the audited boundary modules.

## Step 1 conclusion

The highest-value, fully verified extraction targets are the frozen
calendar/tick literals (F-01, F-02), the duplicated absolute-day rule (F-03),
and a small set of decision-bearing thresholds (F-04–F-06). Detailed evidence
and proposed fixes live in `findings-and-fixes.md`.
