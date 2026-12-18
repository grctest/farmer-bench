# Stage 7 — Crop and spray outcome (do per-cell values reach yield/spray?)

## Intent from the docs

- `lat.md/state-model.md#NAV views` and `lat.md/scoring.md` — grid-enabled runs feed per-cell
  closed quality into NAV through `grid-tick.ts#gridQualityFactorFor`.
- `lat.md/weather.md#Field weather` — drift/hail damage feed crop and spray outcomes;
  `driftSetbackDistanceM` + `driftDepositionFactor` are the priced seam behind label checks.
- `lat.md/spatial-internals.md#Cell nutrient and spray health` — spray damage triggers above
  1.5× label, capped at 0.5; deposit is coverage-capped.

## What works (source-verified)

- **Crop yield/quality:** closed per-cell quality reaches settlement via
  `grid-tick.ts#gridQualityFactorFor` (:274-287), which reads
  `state.gridQuality.fields[fieldId].qDay` (or `qDayByZone[zoneId]`) clamped to [0,1]. Live
  consumers:
  - `engine/crop-completion-harvest.ts#applyHarvestCompletion:658-674` multiplies
    `cumulativeQuality` and `biologicalYieldPerAcre` by `gridFactor` — the grain harvest path.
  - `engine/crop-completion.ts:1429-1445` applies the same multiplier to flower-cut quality and
    biological yield.
  - `engine/observe-views.ts:3003` uses it in the field observation/explain view, so the
    settled cause is at least internally consistent with the lot.
  This is a real effect on a priced decision (yield and grade), not a notice.
- **Spray outcome inside the grid:** `driftExposure01` has live consumers — exactly two, both in
  `grid-tick.ts#updateDirtyChunks`: `driftRetention: 1 - delta.driftExposure01` at :1149
  (default `sprayDepositCell` path) and :1187 (reserved-kernel input). Deposit is written to
  `layers.sprayDeposit` (:1151/:1227), damage to `layers.damage01` (:1155), and both feed the
  `physical` quality channel (:1152-1158). The drift value is therefore **not** consumerless.
- The priced field-spray/drift seam described in the docs is also live and separate:
  `weather.ts#driftDepositionFactor` is called by `crop-operations.ts#applySprayWorkOrder:1049`,
  `bees.ts:250`, `crop-interventions.ts#applySprayDriftComplaints:294` and
  `observe-views.ts:830`; `driftSetbackDistanceM` similarly (:1038/:224/:279/:821).

## What is broken or missing for an agent

- **L4 — `driftExposure01` never reaches a spray *outcome* and drift is one-sided.** The only
  consumers reduce deposit on the **same cell** (`grid-tick.ts:1149,1187`). No consumer credits
  the lost product downwind: `spatial-nutrients-spray-health.ts#sprayDriftTransport` returns
  `downwindDepositLPerAcre` (:638-639), but the grid-tick caller at :531-539 uses only
  `driftLossFactor` and discards the downwind deposit. The separate priced spray seam
  (`driftDepositionFactor`) does not read `driftExposure01` — it derives exposure from wind,
  setback and distance. So per-cell drift changes crop quality, but no spray complaint,
  efficacy verdict or neighbour deposit is priced from it.
- **M3 (cross-reference) — per-cell thermal forcing does not reach crop *development*.** The
  raster `gddAccum` is only read by opt-in reserved kernels (`reserved-kernels.ts:33,63,155`);
  `agronomy.ts` never reads it. Stage/zone GDD progresses on scalar field weather. The effect
  on yield is via the `qDay` multiplier at harvest, not via stage advancement.
- **M1 (cross-reference)** — the agent cannot see the per-cell values that produced the harvest
  haircut; see [01-orientation.md](01-orientation.md) and
  [08-evidence-settlement.md](08-evidence-settlement.md).

## How to fix

- L4: thread `sprayDriftTransport.downwindDepositLPerAcre` into the downwind cells of the zone
  strip (or the neighbouring field's raster) in `grid-tick.ts#applyZoneCommitDeltas`, and add a
  `driftExposure01`-derived term to `crop-interventions.ts#applySprayDriftComplaints` if per-cell
  drift is meant to price complaints. Keep the same-cell retention so existing hashes stay
  stable unless the behaviour is explicitly opted in.
- M3: either feed zone-mean `gddAccum` into the agronomy/zone GDD step through the rollup cache,
  or document that raster GDD is advisory and only `qDay` settles.
- M1: expose the settled `qDayByZone`/`nutrientQByZone` block through `get_grid_status` and
  `get_field_status`.

## Evidence

- **source-verified** caller chains:
  `grid-tick.ts#closeNightChunks:1433-1513` → `state.gridQuality` (`:1733-1740`) →
  `grid-tick.ts#gridQualityFactorFor:274-287` →
  `crop-completion-harvest.ts#applyHarvestCompletion:658` / `crop-completion.ts:1429`.
- `driftExposure01`: `weather-field.ts#cellDelta:309-313` → `grid-tick.ts#updateDirtyChunks:1149,1187`
  → `kernels.ts#sprayDepositCell:206-213` → `layers.damage01`/`physicalQuality` → `qDay`.
- Negative evidence: `downwindDepositLPerAcre` has no consumer after
  `spatial-nutrients-spray-health.ts#sprayDriftTransport:638`.
