# Stage 2 — Threshold table

**Question:** read `spatialNutrientSprayThresholdTable` and compare its N, P/K and spray rows
against the legacy whole-field burn triggers. Is the table the single authority, or a parallel
unpublished table?

**Verdict:** the **constants** are the single authority for both scalar and cell math; the
**table** is a parallel, dashboard-only projection of those constants, not an engine input. N and
spray magnitudes match the documented legacy scalars; P/K was deliberately recalibrated and is now
shared by both paths, so there is no drift.

## What works

- `src/farmbench/engine/spatial-nutrients-spray-health.ts` lines 69-97 lock the magnitudes:
  - N: ratio trigger `1.4`, slope `0.25`, floor `0.3` (`N_BURN_RATIO_TRIGGER`, `N_BURN_SLOPE`,
    `N_BURN_FLOOR`).
  - P/K: ratio trigger `25`, slope `0.05`, floor `0.7`, absolute soil pool floor `1500 kg/ha`
    (`PK_BURN_RATIO_TRIGGER`, `PK_BURN_SLOPE`, `PK_BURN_FLOOR`, `PK_BURN_MIN_SOIL_KGHA`).
  - Spray: over-rate trigger `1.5`, slope `0.4`, cap `0.5` (`SPRAY_OVER_RATE_TRIGGER`,
    `SPRAY_BURN_SLOPE`, `SPRAY_DAMAGE_CAP`).
- `spatialNutrientSprayThresholdTable()` (lines 110-185) builds its `value` strings **from those
  constants** (e.g. `` `soilN/totalN > ${N_BURN_RATIO_TRIGGER}` ``), so the published table cannot
  silently drift in magnitude.
- The scalar path no longer owns separate burn constants: `crop-nutrients.ts#applyCropNutrientUptake`
  calls `burnFactorsForSoil` (line 284) with a comment (lines 273-276) that thresholds are owned by
  `spatial-nutrients-spray-health.ts`. There is therefore one numeric authority, not two.
- `src/farmbench/catalog/data/realism/calibration.json` registers every magnitude
  (`n-burn-*`, `pk-burn-*`, `spray-*`) with provenance ("Mirrors engine constant" / "Legacy-identical"),
  and the test `tests/unit/engine/spatial-nutrients-spray-health.test.ts` (lines 84-104) pins each
  constant and asserts the table rows contain them. **Resolved since prior audit (F3).**

## What is broken or missing

- **The table has no engine caller.** Whole-repo grep shows its only live caller is the Elysia
  dashboard: `_elysia/app/src/sessions/observation.ts:5166`. It is not reachable through the agent
  tool registry. The thresholds the agent needs to reason about an over-rate pass are published
  only in `lat.md` and the human dashboard. **Finding L2.**
- **P/K does not match the historical whole-field trigger literally.** The source comment
  (lines 75-79) states P/K was recalibrated from the unreachable legacy `10x / 2000 kg/ha` pair to
  `25x / 1500 kg/ha`. This is intentional and provenance-registered, but it means the prompt's
  "match legacy scalars exactly" is true for N and spray only. The table's `legacySource` strings
  still name `crop-nutrients.ts phosphorusBurn/potassiumBurn`, symbols that no longer exist there —
  stale prose. **Finding L4 (informational).**
- The header comment says retunes must pass a calibration-review flag; no such flag or authority-map
  registration exists for these constants (`validity/authority-map.ts` registers `sprayDepositCell`
  but not the burn constants). Governance gap, outside the narrow lens.

## Fix

- Publish `spatialNutrientSprayThresholdTable()` through an agent-facing `observe` tool (or include
  it in `get_grid_status`) so the agent can see the authoritative thresholds before acting.
- Regenerate the `legacySource` strings from the constants and mark the P/K row explicitly as
  "recalibrated 25x/1500 (legacy 10x/2000 unreachable)" to avoid implying literal parity.
