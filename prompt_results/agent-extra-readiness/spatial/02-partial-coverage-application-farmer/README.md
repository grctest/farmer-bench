# Audit index — 02-partial-coverage-application-farmer

**Prompt:** `prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md`  
**Lens:** Half-field applications burn locally, spread pests and respect buffers.  
**Verdict:** PARTIAL — zone-level helpers live; cell-raster effects and drift missing

## Evidence legend

- **source-verified** — file/symbol traced in current `src/` with a named live caller chain.
- **runtime-probed** — freshly re-run against current source with `--seed 1` (or a module-level probe importing current symbols).
- **committed-artifact** — pre-existing committed probe output retained as evidence; not re-run this audit.

## Stage index

| Doc | Stage | Verdict |
|---|---|---|
| 01-orientation.md | Orientation — coverage masks, zone acreage, setbacks | Gap: mask preview absent |
| 02-coverage-truth.md | Coverage truth | Works for progress, not for raster effects |
| 03-local-nutrient-deposit.md | Local nutrient deposit | Broken: no raster effect |
| 04-manure-and-buffers.md | Manure and buffers | Partial: setbacks efficacy-only |
| 05-spray-damage-and-pests.md | Spray damage and pests | Partial: scalar live, grid local damage unwired |
| 06-weather-coupling.md | Weather coupling | Partial: drift unpriced |
| 07-live-callers.md | Live callers of the four deposit helpers | Works (callers live), gaps downstream |
| 08-evidence-and-settlement.md | Evidence and settlement | Gap — no tool-driven local evidence |

## What works

- `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`), `applyManureToZones` (`:1001`) and `spreadPestZoneToZone` (`:1228`) are live via `crop-zone-commit.ts:115,549,848,857` (source-verified).
- `coverageCappedRate` (`:492-507`) deliberately caps a partial high-rate pass at `rate × min(1, workedFraction)`, preventing double concentration (source-verified, runtime-probed).
- Field weather and `cellDelta` reach water/thermal quality in `updateDirtyChunks` (`grid-tick.ts:565-662`) (source-verified).
- Zone-commit effects are acreage-proportional via `zone-commit.ts#zoneFactor`, so partial completion settles proportionally (source-verified).

## Open findings

| ID | Severity | Summary |
|---|---|---|
| F1 | High | Half-field deposits stay in zoneSoils, never reach grid N/P/K rasters |
| F2 | High | coverageCappedRate(2,0.5)=1 neutralizes over-rate local burn |
| F3 | Medium | bufferMaskBlocked has no caller; setbacks are efficacy-only |
| F4 | Medium | Tools expose no per-cell burn/spray/coverage state |
| F5 | Medium | driftExposure01 has no consumer |
| F6 | Low | sprayDepositCell and grazing manure input are unwired |

## Now-fixed / resolved

- **Prior "partial pass averaged to whole-field rate" headline is refined, not resolved** — `coverageCappedRate` deliberately caps concentration at label rate (runtime-probed `2×0.5 → 1`), so the dilution risk is replaced by a cap that is undocumented in tool results (F2). (runtime-probed, source-verified)
- **Live-deposit helpers verified (prior suspicion resolved)** — `applyFertilizerToZones`, `applyManureToZones`, `spreadPestZoneToZone` all have live callers in `crop-zone-commit.ts` — the gap is raster writeback, not absence of callers. (source-verified)

Deposit/pest helpers are live, but zone deposits never reach the grid raster, the double rate is capped, buffers/drift are advisory, and reads omit spatial health.

See `findings-and-fixes.md` for exact file/symbol fixes and caller chains.
