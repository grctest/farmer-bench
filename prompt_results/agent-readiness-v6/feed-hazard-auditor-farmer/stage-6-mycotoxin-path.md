# Stage 6 — Mycotoxin path

**Goal:** trace `get_storage_status` and `manage_storage` through wet holding, silo
heating, spoilage, sample-grade suspicion, stored-quality aging, feed use and sale-side
quality; verify weather/storage state rather than caller labels drives the outcome.

**Evidence class:** `source-verified`. No runtime probe.

## Trace

1. **Readout — `get_storage_status`** (order 1.4, phase `*`, read-only) calls
   `preSaleStorageRiskView` → `grainStorageRiskReadout`
   (`src/farmbench/engine/drying.ts`). Per lot it publishes
   `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
   `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `status` and
   `equilibriumMoisturePct`. Grain temperature is the recorded `lot.grainTemperatureC`
   when present, else the provisional 25 °C constant
   (`PROVISIONAL_WARM_GRAIN_TEMP_C`), never the day's air temperature.
2. **Risk index — `mycotoxinRiskIndex`** (`drying.ts`):
   `min(100, max(0, (moisture-14) * (temp-10) * storageHours * coefficient))`,
   coefficient derived from the catalog handling profile (safe-storage moisture and test
   weight), effective moisture capped by the aeration equilibrium, and composed with
   the harvest-stamped field DON via `donAdjustedMycotoxinRisk`. Inputs are persisted lot
   fields, not caller labels.
3. **Wet holding clock** — `advanceWetHoldingClocks`
   (`src/farmbench/engine/storage-logistics.ts`): called from
   `src/farmbench/engine/market-system.ts#createMarketSystem` on every phase with the
   phase window's elapsed hours; crossing the limit pushes a `WET_HOLDING_LIMIT` notice.
   It mutates `wetHoldingHours` only.
4. **Silo heating** — `siloHeatingRisk` (`storage-logistics.ts`): true when moisture >
   20, temperature > 20 and holding hours > 24 (grain) or the lower oilseed gate.
   `market-system.ts#createMarketSystem` evaluates it on each grain/oilseed lot at Night,
   applies `siloHeatingLossBu` (one-night bushel loss), aggregates the cents into
   `postMarketRealizedLoss(next, clock, 'heating', ...)`, and emits a `SILO_HEATING`
   notice naming `manage_storage`. Both the notice and the shrink read the same
   persisted lot state.
5. **Solar/storage spoilage** — `market-system.ts#createMarketSystem` calls
   `grainNightShrinkLoss` (which includes `wetBinSpoilageBu`, open-air exposure and
   `binMixingSpreadPct`) and multiplies by
   `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor(state,
   structureId)` (1.0–2.0 depending on a failed grain bin/silo); the realised loss is
   posted to `storage`.
6. **Stored-quality aging** — `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
   is the single Night writer for root/storability-based shrink and grade regrading
   (`createAgronomySystem` → Night branch); grain/oilseed grade aging is done by
   `market-system.ts` (`grainGradeAfterAging`, `settlementGradeAfterStorage`) and
   `ageStoredGrainGradesNight`.
7. **Feed use** — a stored grain/hay lot is consumed by `manage_livestock action=feed`
   or `mix_tmr`; `feedSafetyAssay` maps moisture ≥ 18 or `storageQuality.storability -
   storageLossPct ≤ 0.4` to `contaminated`, ≥ 14 or ≤ 0.7 to `suspect`, else `safe`.
   The active-lot tick hazard (stage 3) reads the same persisted moisture/spoilage.
8. **Sale-side quality** — `effectiveGradeForLot` (`drying.ts`) sets `sample` when
   `mycotoxinRiskIndex >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50), including co-storage
   contagion via `coStoredMycotoxinRisk`; it is called by `src/farmbench/engine/markets.ts`
   (spot/elevator/direct) and `src/farmbench/tools/registry/logistics.ts#…`
   (`settle_elevator`), `market-channels.ts` and `markets.ts`. Caller grade is ignored.

## Gaps

- `siloHeatingRiskLots` and `SILO_HEATING_EVENT_PROPOSAL` are dead helpers: the live
  tick calls `siloHeatingRisk` per lot directly. Not a functional gap, but an unused
  proposal surface in a doc-adjacent module (`lat.md` documents the gate, not the
  helper).
- `mycotoxinRiskIndex` is capped at 100 but `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` is 50, so
  a lot crossing the threshold becomes `sample` regardless of how much higher it goes;
  the readout provides the congestion band but no named "sample-grade suspected" alert
  in `get_observation` (only the per-lot field). `get_storage_status` is the readout.
- `mycotoxinRiskIndex` depends on `storageHours == wetHoldingHours`, which only advances
  when the lot carries a wet-holding clock (`wetHoldingLimitHours` stamped at harvest
  for wet grain). A dry-binned lot that later picks up moisture has no clock to advance.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `get_storage_status` exposes mycotoxin/wet/silo-heating/sample-grade | `observability.ts#observabilityToolEntries`; `drying.ts#preSaleStorageRiskView` | source-verified | pass |
| Index driven by persisted moisture/temp/hours/DON/equilibrium | `drying.ts#mycotoxinRiskIndex`, `#mycotoxinRiskContextForLot` | source-verified | pass |
| Wet-holding clock advances on every phase | `storage-logistics.ts#advanceWetHoldingClocks`; `market-system.ts#createMarketSystem` | source-verified | pass |
| Silo heating has a real Night loss and notice | `storage-logistics.ts#siloHeatingRisk`; `market-system.ts#createMarketSystem` (`SILO_HEATING`) | source-verified | pass |
| Failed bin/silo raises spoilage | `infrastructure-assets.ts#failedStorageSpoilageFactor`; `market-system.ts` | source-verified | pass |
| Stored quality ages at Night | `crop-quality.ts#advanceStoredCropQuality`; `agronomy.ts#createAgronomySystem` | source-verified | pass |
| Sale-side grade is state-derived and sample-grade capped | `drying.ts#effectiveGradeForLot`; `markets.ts`, `logistics.ts`, `market-channels.ts` | source-verified | pass |
| Feed-side assay reads the same lot truth | `drying.ts`/`livestock-depth.ts#feedSafetyAssay` | source-verified | pass |

## Gate verdict

**Effective:** pass — the mycotoxin loop (wet holding → heating/spoilage → stored
quality → sample grade → feed/sale gate) is live and state-derived.
**Observable:** pass for `get_storage_status`; partial for alerts (`SILO_HEATING`,
`WET_HOLDING_LIMIT` exist; sample-grade suspicion is a field, not an alert).

