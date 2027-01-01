# Stage 6 — NAV

**Question:** does field quality reach scoring so the quality change is visible
in NAV, not only in `data`?

## What the design says

- `lat.md/engine-support.md#Zones and spatial readers`: `zoneCropValues`
  returns null when a field has no live zone stands, letting scoring fall back
  to the field stand with no double count.
- `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` doc comment:
  grid closes have to reach the canonical scoring path; the diagnostic
  `lastGridTickStats()` array alone never affects NAV.

## What the code does

- `src/farmbench/engine/scoring.ts` imports `zoneCropValues`
  (`src/farmbench/engine/realism/zone-nav.ts:17`) and uses it at line 1586 in
  the growing-crops value calculation.
- `zoneCropValues` reads `quality?.qDayByZone[zone.id] ?? quality?.qDay`
  (`zone-nav.ts:50`) and scales the zone stand value by that quality factor.
- Harvest quality also applies `gridQualityFactorFor` in
  `crop-completion.ts:1434` and `crop-completion-harvest.ts:735`.

## Evidence — probe 3 (`probes/probe-03-live-dispatcher-loop.seed1.out`)

- With the settled `qDayByZone` at `1.0`, `computeNav().growingCrops` is `96`
  cents; with `qDayByZone` at `0.2` it is `20` cents (`navSensitivity`).
- Opening (no crop) `growingCrops` is `0` (probe 1), and after two days of a
  planted winter-wheat stand the settled `qDay` is present in
  `state.gridQuality`, i.e. the quality change is materialised in scoring, not
  just in diagnostic data.

## Verdict for this stage

**Working.** The changed zone quality reaches NAV through the canonical
scoring path. The rollup cache is not involved in this path, so no stale cached
mean can mask the NAV change.

## Fix

None required for NAV correctness. The audit found a separate, pre-existing
mismatch in `get_nav_breakdown` zone lines versus the scored total (recorded in
`05-zone-rollup-farmer`); out of scope here.

## Implementation status (2027-01-01)

**No NAV change needed.** Re-verified with probe 3 on the current tree:
`growingCrops` moves 160000 → 32000 cents for `qDayByZone` 1 → 0.2.
