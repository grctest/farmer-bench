# Stage 06 — Quality of service and enabling-tool gates

**Stage verdict:** Partial (source-verified). Hay curing, swath moisture and
wet-baling spoilage are live, state-derived gates in `forage.ts` and are not
waived by hiring a contractor; however the baling hire itself has no
swath/curing join (CB-AUD-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts`) is the enabling tool for `mow_forage`/`rake_forage`/`bale_forage`; `hire_contractor` reports `nextEnablingTool: 'manage_forage'` for baling. | source-verified |
| Reachable | `manage_forage` schedule requires a live windrow for rake/bale and mowed acreage match; `createOperationWorkOrder` binds the `forage_field` effect; the bale order proceeds through the scheduler. | source-verified |
| Executed | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` is the live baling settlement authority; `#baleForage` is the only hay-minting path. `#advanceForageNight` cures windrows nightly. | source-verified |
| Effective | `cureWindrowDay` applies weather-derived drying, rain adds `+9` moisture and `-6` quality, quality floors at 35; `baleForage` requires `status==='ready'` unless salvage and rejects `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22) with `WET_BALING_COMBUSTION_RISK`; combustion risk is persisted and Night can consume a wet lot. | source-verified |
| Observable | `projectForageWindrows` publishes `moisturePct`, `qualityPct`, `rainHits`, `daysToBaleWindow`, `rainRiskDays`, `safeMoistureMinPct/MaxPct`; `buildObservation.forage.windrows` carries the same projection. | source-verified |
| Recoverable | A failed bale retains the windrow and emits `FORAGE_BALE_BLOCKED` with `enablingTool: 'manage_forage'`; `baleForage` returns `PREREQUISITE` / `WET_BALING_COMBUSTION_RISK` / `STORAGE_FULL` without moving cash or inventory. | source-verified |
| Settled | The contractor baling path never calls `baleForage` or `applyForageWorkOrderCompletion`; no caller-supplied quality label is accepted by the hire. `ForageWorkOrderQuality` is derived from machine condition and completed fraction. | source-verified |

## Quality trace

1. **Cut** — `beginForageCut` (forage.ts) computes initial `moisturePct` from
   humidity: `clamp(55, 88, round(68 + (RH-70)×0.25))`, `qualityPct` from
   stand quality, `status:'curing'`.
2. **Cure** — `cureWindrowDay`:
   - `drying = max(0, (tMax+tMin)/2 − 8) × 0.45 + (100 − RH) × 0.12`
   - `rained = precipMm > 1` → `moisture += 9`, `quality −= 6`
   - `status = moisture <= safeMoistureBandPct[1] ? 'ready' : 'curing'`
   - `advanceForageNight` runs this daily.
3. **Bale** — `baleForage`:
   - `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` →
     `WET_BALING_COMBUSTION_RISK`
   - not ready and not salvage (`rainHits >= 2 || qualityPct <= 60`) →
     `PREREQUISITE`
   - `storageCapacityAvailable` → `STORAGE_FULL` with a next-storage hint
   - `qualityFactor` from `forageBaleQualityFactor` (machine condition and
     completed fraction) × baler calibration loss; no caller input
   - `combustionRiskPct` derived from `(moisture − safeMax) / (22 − safeMax)`
   - hay inventory/provenance lot minted; storage cost debited.
4. **Post-bale** — `advanceForageNight` applies storage spoilage, a nightly
   combustion roll (`combustionRiskPct`), and updates `unsaleable`/
   `heatingRisk`; the inventory lot is the same one NAV and ration paths read.

## Caller-label resistance

- `applyForageWorkOrderCompletion` accepts only a `ForageWorkOrderQuality`
  object from the scheduler's state-derived completion pass
  (`crop-operations.ts`); `baleForage` ignores any caller-supplied moisture or
  quality and reads `windrow.moisturePct`/`qualityPct`.
- `hire_contractor` accepts no `moisture`, `quality` or `grade` argument that
  affects hay; `grade` is stored as a written booking spec only.
- No code path found where a paid contractor baling booking writes a `hay`
  lot, or resets a windrow's `moisturePct`/`status` (CB-AUD-05 is the absence
  of a check, not a waiver).

## Findings escalated

- CB-AUD-05 (Medium): the baling hire does not check or disclose the live
  curing window; the agent must cross-read `forage.windrows`.
