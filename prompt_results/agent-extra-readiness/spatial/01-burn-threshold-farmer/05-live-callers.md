# Stage 5 — Live callers

Question: find every live caller of the named helpers; are they reached from a tool-driven work order, or only from tests and benches?

Caller counts from `rg` over `src/` (excluding `node_modules`).

## Per-cell burn / spray health module (`engine/spatial-nutrients-spray-health.ts`)

| Symbol | Live callers in `src/` | Reached from a tool-driven work order? |
|---|---|---|
| `burnFactorsForSoil` (`:259`) | `spatial/kernels.ts:160` (`nutrientCellTick`), `crop-nutrients.ts:284` (legacy scalar), `spatial/grid-tick.ts:1284` (`burnReceiptForZones`), self `:400` (`applyCropNutrientUptakeToCell`) | **Yes** — probe 4 |
| `spatialNutrientSprayThresholdTable` (`:117`) | only `src/_elysia/app/src/sessions/observation.ts:8100` | No — dashboard only, **not an agent tool** |
| `N_BURN_RATIO_TRIGGER`, `N_BURN_FLOOR`, `PK_BURN_*`, `SPRAY_OVER_RATE_TRIGGER`, `SPRAY_BURN_SLOPE` | `burnFactorsForSoil` / `sprayDamageForDeposit`; `N_BURN_FLOOR` also `grid-tick.ts:1299` | Yes |
| `qDayForCell` (`:1182`) | **none** (tests only: `spatial-nutrients-spray-health.test.ts`, `p1-spatial-realism.test.ts`) | **No — zero live callers** |
| `qDayRollup` (`:1216`) | `spatial/grid-tick.ts:1489` (`closeNightChunks`) | **Yes** — probe 4 |
| `applyFertilizerToZones` / `applySprayToZones` / `applyLimeToZones` / `applyManureToZones` | `crop-zone-commit.ts` (E-kernel commits: `:1865`, `:1897`, `:1828`, `:231`); `grazing.ts` (pen manure plan) | **Yes** — probe 4 (fertilize) |
| `coverageCappedRate` (`:497`) | only inside the four zone applications above, with `workedFraction` | Only ever `1` or `undefined` (see `04-partial-coverage.md`) |
| `sprayDamageForDeposit` (`:680`) | `crop-operations.ts:1219` (legacy scalar spray), `sprayOutcomeForCell` (`:749`), `applySprayToZones` | Yes (scalar path) |
| `sprayOutcomeForCell` (`:717`) | `applySprayToZones` | Yes |

## Related helpers named by the prompt

| Symbol | Live callers | Notes |
|---|---|---|
| `workedFraction` (`spatial/coverage.ts:156`) | `scheduler/work-orders.ts:1308` (mask-vs-acres cross-check), `spatial/coverage.ts:215` | does not feed the burn kernel |
| `zoneWorkedFraction` (`crop-zone-commit.ts:203`) | `:1825`, `:1846`, `:1892` | always 1 at commit |
| `gridQualityFactorFor` (`spatial/grid-tick.ts:280`) | `crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306`, `realism/zone-nav.ts:34` | harvest settlement + explain view |
| `buildObservation` (`engine/observe.ts:5509`) | runner/dispatcher | no grid/qDay/burn fields |
| `buffersMaskBlocked` etc. | not in this lens | — |

## Dead / unreachable seams

1. **`qDayForCell` — zero live callers.** The live Night close uses `closeDayCell` (`spatial/kernels.ts:290`) with `DEFAULT_SENSITIVITIES`. `qDayForCell` is an exported parallel implementation of the same formula with a *different* default weighting (uniform 1/6). Any future caller that omits `sensitivities` would produce a different `q_day`. `scripts/check-unused-exports.ts` did not flag it (its baseline logic does not treat this module path as new), so it can silently drift.
2. **`spatialNutrientSprayThresholdTable` — no agent caller.** Only the local dashboard projection (`src/_elysia/.../observation.ts`).
3. **`workedFraction` rate cap — no live caller can pass a non-1 fraction.** See `04-partial-coverage.md`.

## Verdict for this stage

The burn core has real tool-driven callers (`scheduler -> applyZoneDECommit -> applyFertilizerToZones -> zone raster delta -> grid tick -> nutrientCellTick -> burn receipt -> qDayRollup`). Two of the documented helpers (`qDayForCell`, the threshold table) are not on that path, and one guard (`coverageCappedRate` on `workedFraction`) is inert live.
