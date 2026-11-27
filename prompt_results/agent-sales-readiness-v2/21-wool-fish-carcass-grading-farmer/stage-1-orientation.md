# Stage 1 — Orientation

The agent needs to see wool, fish and carcass lots with their grades and dressing yields before it commits to a sale. **Partly works:** livestock and pond reads exist, and `FieldObservation`/herd views carry substantial production state, but the core observation exposes no lot grade, no dressing yield and no projected fish grade, so the two decision variables this persona exists to manage are invisible at the top level.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:1249`) assembles fields, herds, finance, alerts and a new sales slice. The `sales.saleableLots` view (`observe.ts:571-593`, populated at `src/farmbench/engine/observe-views.ts:325`) reports `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit` and enabling tools for crop lots.
- Herd observations carry welfare (`observe.ts:232-237`, `src/farmbench/engine/observe-alerts.ts:1340-1367`), and `get_herd_status`/`get_welfare_report` reads are available (`[[lat.md/tool-catalog#Field and animals]]`).
- `get_fish_pond_status` (`src/farmbench/tools/registry/crop-animal-expansion.ts:534-558`) reports health, survival, grow-out days and harvest readiness via `fishPondStatus` (`src/farmbench/engine/animal-enterprises.ts:207-225`), plus published provisional economics. [[lat.md/livestock#Dairy and processing]]
- `get_inventory` surfaces graded lots (`src/farmbench/tools/registry/observe.ts#observeToolEntries`) and NAV lot lines come from `src/farmbench/engine/zone-observability.ts#lotNavLines`.

## What is broken or missing for an AI agent

- **F-04:** `fishPondStatus` (`animal-enterprises.ts:207-225`) has no `fishGrade` field even though `fishGrade` is a pure health-derived grade at `:198-204`. The 85/70 thresholds (`FISH_GRADE_HEALTH_THRESHOLDS`, `:48-51`) are not published by `get_fish_pond_status`, so an agent cannot tell which care action will secure an A lot.
- Wool and carcass grades are constant `'A'` (`animal-enterprises.ts:183`; `src/farmbench/tools/registry/animal-care.ts:973`), so even `get_inventory` offers no grade contrast to plan against (F-01).
- No `dressingYieldPct` exists in the observation or state model at all (F-02), so the yield dimension of the persona is unobservable before sale. [[lat.md/tools#Observations]]
- No `POND_GRADE_DOWNGRADE` alert exists in the alert assembly; the agent gets a generic `POND_HEALTH_ALERT` from `advanceAquacultureNight` (`animal-enterprises.ts:353-357`) without a grade consequence.

## How to fix

1. Add `projectedGrade: fishGrade(pond.healthPct)` and the grade thresholds to `fishPondStatus` and `get_fish_pond_status`.
2. Add a `lots[]` slice to `Observation` with `productId`, `grade`, `valueCents` and any `dressingYieldPct`, and surface a `POND_GRADE_DOWNGRADE` alert with `enablingTool:'manage_fish_pond'`.
3. Emit real wool/carcass grades at the two lot-mint sites so there is something to observe.

## Evidence

`src/farmbench/engine/observe.ts:232-237,571-593,1249`; `src/farmbench/engine/observe-views.ts:325,358`; `src/farmbench/engine/observe-alerts.ts:1340-1367`; `src/farmbench/engine/animal-enterprises.ts:48-51,183,198-225,353-357`; `src/farmbench/tools/registry/crop-animal-expansion.ts:534-558`; `src/farmbench/tools/registry/animal-care.ts:973`. [[lat.md/tools#Observations]] [[lat.md/livestock]] Probe unavailable (shared-mount EIO), see folder README.
