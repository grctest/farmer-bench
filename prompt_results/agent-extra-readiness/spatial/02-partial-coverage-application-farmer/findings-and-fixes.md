# Findings and fixes — partial-coverage application farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run.

---

## F1 — High: zone deposits never reach the cell raster

**Source:** `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`) and `applyManureToZones` (`:1001`) mutate `ZonePlot.soil`; `crop-zone-commit.ts:547-557,115` writes them to `field.zoneSoils`. Grid burn reads `layers.nitrogenKgHa/phosphorusKgHa/potassiumKgHa` (`grid-tick.ts:601-603`), whose only production writes are `layers.ts:109` (fill) and `:150-152` (`seedSoils`). `applyCropNutrientUptakeToCell` (`:314`) has no caller.

**Impact:** a tool-driven half-field pass cannot change a cell burn factor; the local-burn guarantee is false through the public surface.

**Fix:** map `zoneSoils` deltas into grid rasters via `zoneStripsForField` on zone commit, mark chunks dirty, and call the shared burn helper at Night close. Add a tool-driven test for worked vs headland cells.

---

## F2 — High: double-rate half-field is capped to label rate

**Source:** `spatial-nutrients-spray-health.ts#coverageCappedRate:492-507` returns `rate * min(1, workedFraction)`; `applyFertilizerToZones:546` and `applyManureToZones:1029` use it.

**Runtime probe:** `pure.ts` — `coverageCappedRate(2, 0.5) = 1`.

**Impact:** the persona's "half field at double per-acre rate burns locally" cannot occur; the engine deliberately prevents double concentration. This is documented but not surfaced in tool results.

**Fix:** display `nominalRate`, `appliedRate` and `rateCapped: true` in fertilize/spray tool results; if over-rate burn is desired, expose an explicit override that still charges the full input cost.

---

## F3 — Medium: `bufferMaskBlocked` is dead

**Source:** `bufferMaskBlocked` (`:989-996`) has no caller in `src/farmbench`; `applyManureToZones` enforces setbacks through `manureSetbackCheck` (`:1040-1050`) efficacy instead.

**Runtime probe:** `pure.ts` — predicate returns true at 20 m for a 30 m buffer, false at 40 m, but no production path invokes it.

**Fix:** call it per target zone/strip and record masked zones in the application log, or delete it and document efficacy-only setbacks.

---

## F4 — Medium: read surface omits coverage-relevant spatial health

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns cellM/checksum/moisture/zoneMoisture only; `get_zone_detail` cells are index stubs (`observability.ts:1144-1147`); no tool reads `gridQuality`/`qDayByZone`/`sprayDamage`.

**Fix:** publish per-zone N/P/K, burn, sprayDamage, pest and qDay fields, and a decoded coverage mask preview.

---

## F5 — Medium: `driftExposure01` has no consumer

**Source:** `weather-field.ts#cellDelta:144-148` computes it; grep finds no consumer. `grid-tick.ts#updateDirtyChunks:638` debits physical quality for hail only.

**Fix:** feed `driftExposure01` into grid spray deposit/retention; do not describe convective rain correlation as field-local storms.

---

## F6 — Low: `sprayDepositCell` unwired; `grazing` builds unused manure input

**Source:** `kernels.ts#sprayDepositCell:201` has no caller; `grazing.ts:523-631` constructs an `applyManureToZones` input but never calls it.

**Fix:** wire the kernel into `updateDirtyChunks` and either call the manure helper from grazing settlement or remove the unused seam.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Half-field deposits stay in `zoneSoils`, never reach grid N/P/K rasters |
| F2 | High | `coverageCappedRate(2,0.5)=1` neutralizes over-rate local burn |
| F3 | Medium | `bufferMaskBlocked` has no caller; setbacks are efficacy-only |
| F4 | Medium | Tools expose no per-cell burn/spray/coverage state |
| F5 | Medium | `driftExposure01` has no consumer |
| F6 | Low | `sprayDepositCell` and grazing manure input are unwired |

**Blockers to the lens:** F1 and F2; without them the half-field persona cannot burn locally through tools, and F3/F4 prevent verifying buffers or local effects.
