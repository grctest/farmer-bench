# Prompt: The zone-strip-geometry farmer

Audit of `prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md` for the
narrow lens: **uneven zone acreage → proportional full-width cell strips →
headland exclusion → zero-row neutrality → honest zone/field rollups**.
Re-derived from the current tree on 2026-12-29 with fixed seed `1`
(`realism_v1`, 1 m grid).

## Current status (2027-01-01)

**Pass — the strip-geometry lens is fully enforced end to end.** Every finding
F-01..F-05 and F-07 is implemented and verified; F-06's generator support is
implemented, while its committed 365-day artifact is the one **Blocked** item
(regenerating it requires a 3-seed × 365-day run that is out of scope here; the
post-fix probe records the existing artifacts' missing `qDay`/strip fields).

- F-01 (pre-tick strip observability): fixed in `get_grid_status` (and
  `buildObservation`), verified before the first tick.
- F-02 (stale standard contract): current tree is single-realism and the gate
  tests pass.
- F-03 (`headlandAcres` live caller + payload): `describeFieldZones` calls it,
  and `strips.headlandAcres` is published.
- F-04 (`zoneIndexCache` signature): now keyed on field acres + grid dims +
  zones.
- F-05 (`tool-plumbing.md` drift): `strips`/`headlandAcres`/`checksum` vs
  `liveChecksum` documented.
- F-06 (year-scale evidence): `gridEvidenceSummary` now emits strip geometry;
  the committed reference/bench artifacts are unchanged (Blocked, see
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status)).
- F-07 (`smoke` zone config): `farmbench smoke --zones <json>` now runs one real
  dispatcher day and reports geometry.

## Verdict (audit-time, 2026-12-29)

**Pass with caveats — strip geometry is proportional, headland-safe, zero-row
neutral, properly cell-addressed and live in Night close and scoring. The main
gaps are observability before the first tick, a stale "standard is grid-free"
contract, one dead published helper, and thin committed year-scale geometry
evidence.**

What works (probe-backed):

- 70/30 acreage maps to 70/30 rows with largest-remainder rounding:
  `566/243` on the 809-row seed-1 field (probe 3), `45/19` on 64 rows,
  `7/3` on 10 rows (probe 2).
- The final allocation always sums to `usableRows`; no cell is dropped or
  duplicated, and total strip coverage never overlaps (probe 2).
- Zone acres below field acres leave tail rows out of every strip:
  28/8 of 40 acres covers 728 of 809 rows and reports 81 headland rows
  (probe 3), with no double-counting (probe 2).
- A squeezed zone (39.99/0.01 ac) yields `[]`, stays in the rollup as neutral
  `1`, and does not skew `fieldQDay` (probe 3).
- Strip rows index cells as `row * cols + col`; `zoneMean` matches a direct
  mean (`449.5`) and changing a strip cell changes `hashCells` (probe 2).
- The strip builder is live: `zoneStripsForField` → `closeNightChunks` →
  `qDayRollup` writes `state.gridQuality`; `gridQualityFactorFor` feeds
  harvest and scoring, and NAV moves when zone quality moves (probe 4).
- `get_grid_status` exposes per-zone `startRow`, `rows`, `cols`,
  `coveredCells` and `headlandRows` once the grid entry exists (probes 1, 3, 5).

Defects (see [findings-and-fixes.md](findings-and-fixes.md)):

- **F-01 (Medium):** `get_grid_status` returns `liveGrid: null` before the first
  phase tick, so the agent cannot see strip row ranges while acting in the
  opening Morning phase (probe 1).
- **F-02 (Medium):** `buildStartingState` always attaches zones + `gridRef` and
  `gridTickEnabled` no longer checks the ruleset, contradicting
  `lat.md/spatial-realism.md` ("returns false for `standard`") and breaking two
  `grid-tick-wiring.test.ts` cases (one by 5 s timeout).
- **F-03 (Low):** `headlandAcres` is a published helper with no live caller;
  `describeFieldZones` duplicates its arithmetic inline.
- **F-04 (Low):** `zoneIndexCache` is keyed only on `zone.id:zone.acres`, not
  field acres or grid dimensions.
- **F-05 (Low):** `tool-plumbing.md` omits the actual `strips` /
  `headlandRows` payload of `get_grid_status`.
- **F-06 (Low):** the committed seed-1 year artifacts record no `qDayByZone` or
  strip geometry, and the opening field is an equal 20/20 split.
- **F-07 (Low):** `farmbench smoke --seed 1` is a clock-only no-op
  (`m0_noop_clock_smoke`) and cannot configure zones, contrary to the prompt's
  suggested harness.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Per-zone acres + gridRef visible in opening state | yes (`Z-01` 20 ac / `Z-02` 20 ac; 200×809 ref) | `runtime-probed` (probe 1) |
| Strip row ranges before first tick | **no** (`liveGrid: null`) | `runtime-probed` (probe 1) |
| Strip row ranges after first tick | yes (`405/404` rows; `strips.zones`) | `runtime-probed` (probe 1) |
| Public uneven-zone config | yes (`define_management_zones` 28/12 → 70/30) | `runtime-probed` (probe 5) |
| Proportional mapping | `45/19`, `566/243`, `7/3` (each within 1 row of 70/30) | `runtime-probed` (probes 2, 3, 5) |
| No dropped/duplicated cells | 0 overlaps, total == usable rows | `runtime-probed` (probe 2) |
| Headland exclusion | 728 covered / 81 headland; excluded from rollups | `runtime-probed` (probes 2, 3) |
| Zero-row neutrality | `[]`, rollup value `1`, field not skewed | `runtime-probed` (probes 2, 3) |
| Cell addressing + hash | `row*cols+col`; mean `449.5`; hash changes | `runtime-probed` (probe 2) |
| Live caller consumes strips | `applyGridTickToState` → `closeNightChunks` → `qDayRollup` → `state.gridQuality` | `source-verified` + `runtime-probed` (probe 4) |
| Geometry affects settlement | `gridQualityFactorFor` in crop completion; NAV 22,052,728 vs 22,052,731 | `runtime-probed` (probe 4) |
| Committed 365-day geometry evidence | bench records only hash/timing; no `qDayByZone` | `committed-artifact` (probe 4) |
| Named unit tests | `crop-zones`: 13 pass; `grid-tick-wiring`: 14 pass, 4 fail | `runtime-probed` |

## Report contents

- [verification.md](verification.md) — method, evidence classes, probes, unit-test results, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-orientation.md](01-orientation.md)
- [02-proportional-mapping.md](02-proportional-mapping.md)
- [03-last-zone-remainder.md](03-last-zone-remainder.md)
- [04-headland-exclusion.md](04-headland-exclusion.md)
- [05-zero-row-neutrality.md](05-zero-row-neutrality.md)
- [06-cell-addressing.md](06-cell-addressing.md)
- [07-live-caller.md](07-live-caller.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- `probes/` — fixed-seed `--seed 1` probe sources and outputs

## Method

- Read `README.md` and the non-test `lat.md` docs named by the prompt, with
  emphasis on `spatial-realism.md#Field zones`,
  `spatial-internals.md#Cell addressing and hashing`,
  `engine-support.md#Zones and spatial readers`, plus `tool-plumbing.md` and
  `spatial-realism.md#Grid truth` for observability and tick wiring.
- Traced every named helper to a live caller and observable effect in `src/`.
- Ran five fixed-seed `--seed 1` probes (`probes/*.ts` → `probes/*.out`) and
  the two named unit-test files.
- No live model provider was invoked and no full 365-day live dispatcher year
  was executed (see [verification.md](verification.md)).
