# Findings and fixes — 02-partial-coverage-application-farmer

Severity: Critical → High → Medium → Low. Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe run against the current source.

**Evidence labels:** source-verified = traced in current `src/`; runtime-probed = re-ran a `--seed 1` probe this audit; committed-artifact = pre-existing committed probe output retained as evidence.

**Seed-1 run used throughout:** `farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, finalHash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`, via the `noop_loop` driver. No live model provider was invoked.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Half-field deposits stay in zoneSoils, never reach grid N/P/K rasters |
| F2 | High | coverageCappedRate(2,0.5)=1 neutralizes over-rate local burn |
| F3 | Medium | bufferMaskBlocked has no caller; setbacks are efficacy-only |
| F4 | Medium | Tools expose no per-cell burn/spray/coverage state |
| F5 | Medium | driftExposure01 has no consumer |
| F6 | Low | sprayDepositCell and grazing manure input are unwired |

---

## F1 — High: Zone deposits never reach the cell raster

**Source:** `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`) and `applyManureToZones` (`:1001`) mutate `ZonePlot.soil`; `crop-zone-commit.ts:547-557,115` writes them to `field.zoneSoils`. Grid burn reads `layers.nitrogenKgHa/phosphorusKgHa/potassiumKgHa` (`grid-tick.ts:601-603`), whose only production writes are `layers.ts:109-111,150-152`.

**Live caller chain / probe:** Tool fertilize/manure → work order → `crop-zone-commit.ts` → `field.zoneSoils`; grid tick reads a separate raster with no writeback (source-verified).

**Evidence:** source-verified

**Impact:** A tool-driven half-field pass cannot change a cell burn factor; the local-burn guarantee is false through the public surface.

**Fix:** Map `zoneSoils` deltas into grid rasters via `zoneStripsForField` on zone commit, mark chunks dirty, and call the shared burn helper at Night close. Add a tool-driven worked-vs-headland test.

---

## F2 — High: Double-rate half-field is capped to label rate

**Source:** `coverageCappedRate` (`spatial-nutrients-spray-health.ts:492-507`) returns `rate * min(1, workedFraction)`; used by `applyFertilizerToZones:544`, `applyManureToZones:1029` and the spray path at `:821`.

**Live caller chain / probe:** Runtime probe on current source: `coverageCappedRate(2, 0.5) = 1`, `coverageCappedRate(2, 1) = 2` (runtime-probed).

**Evidence:** runtime-probed, source-verified

**Impact:** The persona's "half field at double per-acre rate burns locally" cannot occur; the engine deliberately prevents double concentration, and tool results do not disclose the cap.

**Fix:** Display `nominalRate`, `appliedRate`, `rateCapped: true` in fertilize/spray tool results; if over-rate burn is desired, expose an explicit override that still charges full input cost.

---

## F3 — Medium: bufferMaskBlocked is dead

**Source:** `bufferMaskBlocked` (`:989-996`) has no caller in `src/farmbench`; `applyManureToZones` enforces setbacks through `manureSetbackCheck` efficacy instead (`:1040-1050`).

**Live caller chain / probe:** No live caller chain; the predicate exists but is never invoked.

**Evidence:** source-verified

**Impact:** A partial pass cannot be shown to have masked setback cells; only an efficacy penalty is observable.

**Fix:** Call it per target zone/strip and record masked zones in the application log, or delete it and document efficacy-only setbacks.

---

## F4 — Medium: Read surface omits coverage-relevant spatial health

**Source:** `tools/registry/grid.ts#liveGridSummary:39-75` returns cellM/checksum/moisture/zoneMoisture only; `get_zone_detail` cells are index stubs (`runner/observability.ts`); no tool reads `gridQuality`/`qDayByZone`/`sprayDamage` (source-verified).

**Live caller chain / probe:** `get_grid_status` ← `liveGridSummary`; no spatial-health reader exists in `tools/`.

**Evidence:** source-verified

**Impact:** An agent cannot verify that only the worked half gained nutrients or burned.

**Fix:** Publish per-zone N/P/K, burn, sprayDamage, pest and qDay fields, plus a decoded coverage-mask preview.

---

## F5 — Medium: driftExposure01 computed but never priced

**Source:** `weather-field.ts#cellDelta:144-148` computes `driftExposure01` from a downwind mask; no consumer in `src/farmbench`. `grid-tick.ts:638` debits physical quality for hail only.

**Live caller chain / probe:** `cellDelta` ← `updateDirtyChunks` (`grid-tick.ts:565`); the drift value is discarded by `cellWeatherInputs:156-171` and the tick (source-verified).

**Evidence:** source-verified

**Impact:** Downwind drift cannot shift which cells receive a local spray within the grid path.

**Fix:** Feed `delta.driftExposure01` into the grid spray deposit/retention path; do not describe convective-rain correlation as field-local storms.

---

## F6 — Low: sprayDepositCell unwired; grazing builds unused manure input

**Source:** `kernels.ts#sprayDepositCell:201` has no caller; `grazing.ts:523-631` constructs an `applyManureToZones` input but never calls it (source-verified).

**Live caller chain / probe:** No live caller for either seam.

**Evidence:** source-verified

**Impact:** Published kernels/inputs have no observable effect.

**Fix:** Wire the kernel into `updateDirtyChunks` and either call the manure helper from grazing settlement or remove the unused seam.

---

## Now-fixed / resolved since the previous audit

- **Prior "partial pass averaged to whole-field rate" headline is refined, not resolved** — `coverageCappedRate` deliberately caps concentration at label rate (runtime-probed `2×0.5 → 1`), so the dilution risk is replaced by a cap that is undocumented in tool results (F2). Evidence: runtime-probed, source-verified.
- **Live-deposit helpers verified (prior suspicion resolved)** — `applyFertilizerToZones`, `applyManureToZones`, `spreadPestZoneToZone` all have live callers in `crop-zone-commit.ts` — the gap is raster writeback, not absence of callers. Evidence: source-verified.

## Verified working (not findings)

- `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`), `applyManureToZones` (`:1001`) and `spreadPestZoneToZone` (`:1228`) are live via `crop-zone-commit.ts:115,549,848,857` (source-verified).
- `coverageCappedRate` (`:492-507`) deliberately caps a partial high-rate pass at `rate × min(1, workedFraction)`, preventing double concentration (source-verified, runtime-probed).
- Field weather and `cellDelta` reach water/thermal quality in `updateDirtyChunks` (`grid-tick.ts:565-662`) (source-verified).
- Zone-commit effects are acreage-proportional via `zone-commit.ts#zoneFactor`, so partial completion settles proportionally (source-verified).

## Scope guardrails observed

Farmer home life, post-death succession, unrelated tech trees, and marketing were not audited except where the named lens directly changes them. No source, test, config, lat.md, prompt, or reference artifact was modified.
