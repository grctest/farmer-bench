# Stage 1: Orientation — grade and yield before sale

**Auditor question.** Does buildObservation expose wool, fish and carcass lots with grade and dressing yield before sale?

## Design claim

The sales slice should show grade, grade-adjusted quote and enabling tool before the agent commits to a sale; the persona also needs dressing yield to compare lots.

## Source-verified evidence

`engine/observe-views.ts#buildSalesObservationSlices` (`:619-640`) emits `saleableLots` with `grade` read by `engine/harvest.ts#readGrainLotQuality` (`:657-670`) and a grade-adjusted `netQuoteCentsPerUnit`. `engine/observe.ts#PondObservation` (`:992-1002`) exposes id/field/acres/fingerlings/daysGrowing/daysRemaining/harvestReady/healthPct — no grade and no dressing yield. `engine/observe.ts#SalesObservation#credentials` (`:1520-1550`) covers certifications/identity/chain, not animal grade. `tools/registry/crop-animal-expansion.ts#get_fish_pond_status` (`:637-665`) publishes `gradeMultipliers` but not the A≥85 / B≥70 health thresholds at `engine/animal-enterprises.ts#fishGrade` (`:286`) / `FISH_GRADE_HEALTH_THRESHOLDS` (`:123-126`). `src/` contains no `dressingYieldPct` field in any observation type.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. No tool call in the seed-1 year exposed a wool/fish/carcass lot (driver crop list was `corn_early` only).

## Verdict

**PARTIAL — grade is visible on inventory lots in the generic sales slice, but fish projected grade, fish thresholds and dressing yield are not observable before sale.**

## Fix

Add `projectedGrade: fishGrade(pond.healthPct)` and `gradeThresholds` to `fishPondStatus` and `get_fish_pond_status`, add a `POND_GRADE_DOWNGRADE` alert naming `manage_fish_pond`, and add a persisted `dressingYieldPct` to lot/sale observation.

