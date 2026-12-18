# Gate 2 — Immediate and stateful (oats)

**Gate requirement:** the first effect changes persisted stand, field/pest,
work-order or grain/straw lot state.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_storage`, `plant_intercrop` (Gate 1 tuples) |
| Registration and availability predicate | As Gate 1 |
| Handler | `createPlantingWorkOrder`; `applyCropWorkOrderCompletion`; `manageStorage`; `plantIntercrop` `[source-verified]` |
| Engine mutation | Plant → `CropStand`; frost kill → `stage:'failed'`; harvest → inventory lot + straw lot + field-history yield row; storage → `storageQuality` + wet clock `[source-verified]` |
| Scheduler/Night caller | Scheduler completion `src/farmbench/engine/scheduler/index.ts:2688`; agronomy kill gates `src/farmbench/engine/agronomy.ts:1869-1935`; market Night `src/farmbench/engine/market-system.ts:526-755` |
| Persisted state | See below |
| Observation/alert | See Gate 6 |
| Recovery action | See Gate 7 |
| Buyer/disposal gate | None for the first mutation |
| Ledger/NAV settlement | Seed debit at dispatch; harvest lot value at mint; storage loss at Night `[source-verified]` |
| Evidence class | source-verified |

## First persisted mutations by omission

1. **Frozen / cold seedbed.** `seedQuality` is `germinationFactor(soilTempC,
   coldGerminationMinC) × seedLotFactor` rounded to four decimals and written
   on the stand; cold soil produces a persisted quality below 1, not a notice
   only. Below 4 °C for oats the factor is 0 and planting is refused
   `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:208-224,
  :1442-1465; src/farmbench/engine/varieties.ts#germinationFactor]`.
2. **Frost at boot.** `evaluateCropKillGates` returns `killCause:'frost'` for a
   frost below oats hardiness (-5 °C, non-hardened ramp to zero at -7.2 °C) and
   the agronomy tick writes `stage:'failed'`, `dailyQuality: 0`, `deathCause`,
   and clamps `cumulativeQuality` to at most 0.02
   `[source-verified: src/farmbench/engine/crop-kill-gates.ts:140-269;
  src/farmbench/engine/agronomy.ts:1922-1936;
  src/farmbench/engine/weather.ts:55-83;
  src/farmbench/engine/timing-curves.ts:250-266]`.
3. **Crusting / thin stand.** `crustLossPct`, `emergedPlantsPerAcre`,
   `targetPlantsPerAcre`, `replantRecommended` are written onto the stand
   `[source-verified: src/farmbench/engine/crop-zones.ts:1848-1958;
  src/farmbench/engine/agronomy.ts:1960-1995]`.
4. **Drought at boot.** `waterStressKyStage` and `etDeficitFactor` telemetry are
   written on the stand; the water channel enters `dailyQuality`/yield
   `[source-verified: src/farmbench/engine/agronomy.ts:1946-1995;
  src/farmbench/engine/yield.ts:200-250, :252-328]`.
5. **Harvest.** The grain lot `L-<order.id>` is minted with quantity, moisture,
   test weight, grade and value; a `straw-bedding` lot is minted for a
   `straw_yielding` crop; the stand is cleared and a harvest-summary row is
   upserted `[source-verified:
  src/farmbench/engine/crop-completion-harvest.ts:1407-1574, :574-585,
  :1635-1732]`.
6. **Storage.** Bin entry fills `storageQuality.storedYearIndex/storedDay/
   handlingClass`; a wet oats lot carries `wetHoldingHours`/
   `wetHoldingLimitHours` from harvest `[source-verified:
  src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry;
  src/farmbench/engine/drying.ts#wetHoldingClockAtHarvest]`.

## Oats-specific checks

- The planted stand persists the oats GDD target (1100 °C-days from 4.4 °C
  base) and the 0.85 final-stand fraction in its yield population factor
  `[source-verified: src/farmbench/engine/crop-completion.ts:1025-1026;
  committed-artifact: src/farmbench/catalog/data/crops/oats.json]`.
- A failed oats stand stays on the field as `stage:'failed'`; it is not
  deleted, so the next planting must be an explicit replant
  `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:845-885;
  src/farmbench/engine/crop-completion.ts:794-804]`.
- No oats pest state is ever written because no oats pest profile exists
  (F1) `[source-verified: src/farmbench/engine/pests.ts:339-507]`.

## Verdict

**Pass.** Each audited omission has a first effect that is persisted on the
stand, field, work order, grain lot or straw lot rather than reported only.
