# Prompt: The zone-rollup farmer

Audit of `prompts/extra-prompts/spatial/05-zone-rollup-farmer.md` for the narrow
lens: **cell quality → zone means → field quality → NAV**, run against the tree
as of 2026-12-29 (fixed seed `1`, ruleset `realism_v1`).

## Verdict

**Implemented and verified — the rollup is live, acreage-weighted, agent-readable,
and its NAV audit split reconciles to the scored growing-crop total while grid
quality is below 1.** All five findings from the original audit are enforced;
the only caveat is that the full 365-day zoned reference-year artifact was not
regenerated under the environment's compute guardrail, and a short-horizon
seed-1 zoned calibration probe now records `qDayByZone` and zone NAV instead
(see `probes/probe-05-zoned-rollup-calibration.seed1.out`).

Post-fix changes: field/zone quality is projected into the observation and zone
readers via the persisted `state.gridQuality` seam (`get_grid_status` prefers it
over process-local tick stats); `zoneGrowingLines` applies the same zone quality
factor as `zoneCropValues` so `get_nav_breakdown` zone lines sum to
`growingCrops`; the live close delegates to `qDayForCell`; and
`get_management_zones` / `define_management_zones` now surface the
acreage-weighted `rollupZoneScalars`. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-fix-verified).

### Original audit verdict (pre-fix record)

**Pass with caveats — the rollup is live and correctly acreage-weighted, but the
agent cannot reliably see field/zone quality, and the NAV zone lines disagree
with the scored growing-crop total whenever grid quality is below 1.**

- The live chain works: `applyGridTickToState` → `closeNightChunks` →
  `qDayRollup` writes `state.gridQuality`; `scoring.cropAssetValues` →
  `zoneCropValues` consumes it, and harvest applies `gridQualityFactorFor`.
- Uneven-zone weighting is correct: field quality weights zone means by acres,
  and the NAV penalty tracks zone acreage (probe 3: −521c big-zone-low vs −47c
  small-zone-low).
- Two medium defects (now fixed): field/zone grid quality is missing from the observation
  and zone readers (only a process-local `get_grid_status` stat exposes it), and
  `get_nav_breakdown`'s per-zone lines ignore the grid quality factor.
- Two low defects (now fixed): `qDayForCell` is a published helper with no live caller
  (duplicated by `kernels.ts#closeDayCell`), and `rollupZoneScalars` is computed
  but never surfaced to the agent.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Opening orientation under seed 1 | `realism_v1`, grid on, Z-01 20ac / Z-02 20ac, zones + acreage visible | `runtime-probed` (probe 1) |
| Field/zone `qDay` before acting | **not exposed** in observation / zone detail / management zones | `runtime-probed` (probe 1) |
| `qDayForCell` bounded, geometric | bounded [0,1]; throws unless sensitivities sum to 1 | `runtime-probed` (probe 2) |
| GDD weighting | thermal channel weighted by tick GDD; 0.406 vs plain 0.700 | `runtime-probed` (probe 2) |
| `qDayRollup` acreage weighting | 90ac@0.2 + 10ac@1.0 → field 0.28 (not 0.60) | `runtime-probed` (probe 2) |
| `rollupZoneScalars` acreage weighting | 90ac@0.2 + 10ac@1.0 → 0.28 | `runtime-probed` (probe 2) |
| `zoneCropValues` consumed by scoring | NAV growingCrops moves with `qDayByZone` | `runtime-probed` (probe 3) |
| Live tick writes `qDayByZone` | Night close writes both zones; cell counts track acreage | `runtime-probed` (probe 3) |
| Rollup cache is memo-only | hit/miss/bump preserve exact value | `runtime-probed` (probe 2) |
| `qDayForCell` live caller | **none in `src/`** (tests only) | `source-verified` |
| `get_nav_breakdown` zone lines vs total | **diverges** by the grid factor | `runtime-probed` (probe 3) |
| Year-scale guarantee | committed seed-1 1,460-tick realism bench; no live full year run | `committed-artifact` (probe 4) |

## Report contents

- [verification.md](verification.md) — method, evidence classes, live-caller chains, probes, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-cell-quality.md](02-cell-quality.md)
- [03-zone-means.md](03-zone-means.md)
- [04-uneven-zones.md](04-uneven-zones.md)
- [05-zone-value.md](05-zone-value.md)
- [06-field-quality-and-nav.md](06-field-quality-and-nav.md)
- [07-live-callers.md](07-live-callers.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- `probes/` — fixed-seed `--seed 1` probe sources and outputs

## Method

- Read `README.md` and the non-test `lat.md` docs named by the prompt:
  `spatial-internals.md#Cell nutrient and spray health`,
  `engine-support.md#Zones and spatial readers`, `spatial-realism.md#Field zones`,
  `scoring.md`, `simulation.md` (plus related sections for the tick clock).
- Traced every named helper to a live caller and observable effect in `src/`.
- Ran four fixed-seed `--seed 1` probes (`probes/*.ts` → `probes/*.out`).
- No live model provider was invoked and no full 365-day live dispatcher year
  was executed (see [verification.md](verification.md) limitations).

