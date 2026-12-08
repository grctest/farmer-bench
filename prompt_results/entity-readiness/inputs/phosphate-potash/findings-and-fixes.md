# Findings and fixes: `fertilizer-p2o5` / `fertilizer-k2o`

Counts: **Critical 0 · High 0 · Medium 2 · Low 4**.
All findings are source-verified. Runtime behaviour is **not re-probed**.

---

## PK-1 (Medium) P/K runoff is gated to "managed" fields

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/engine/soil.ts]]:1392-1397 returns `{0,0}` unless the field has a crop stand, residue, or an erosion record.
- **Why it matters:** a pre-plant P/K application to a bare opening field cannot exhibit the documented runoff loss (thresholds 12/90 kg/ha, soil.ts:1355-1456) until a stand or residue exists, so "worst use" is unobservable in the most likely application window.
- **Exact fix:** treat a non-zero applied P/K pool (or a recent application stamp) as managed, or compute runoff whenever the pool exceeds the agronomic band.
- **Positive regression:** bare field with P above 12 kg/ha and 25 mm rain → non-zero P runoff.
- **Negative regression:** bare field below the band → zero runoff.
- **Re-verified:** `soil.ts:1355-1357,1379-1412,1420-1456`; the same `managedField` gate is at `agronomy-field-weather.ts:157-160,357-367` (source-verified).

## PK-4 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence of calibration).
- **Where:** provisional sufficiency magnitudes ([[../../../lat.md/nutrient-herd-detail.md]]:19); no committed P/K response benchmark.
- **Why it matters:** profitability of applying P/K cannot be established from source, and one seed would not establish it.
- **Exact fix:** add a committed fixed-seed P/K response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** committed report reproduces net return for seed 42.
- **Negative regression:** unfertilized control returns less by the documented margin.
- **Re-verified:** provisional sufficiency labels remain in `lat.md/nutrient-herd-detail.md`; no committed P/K response benchmark exists (source-verified absence).

## PK-2 (Low) No K stratification/placement memory

- **Evidence class:** source-verified.
- **Where:** stratification is updated only for `fertilizer-p2o5` ([[../../../src/farmbench/engine/crop-operations.ts]]:618-626).
- **Why it matters:** K placement effects are not represented even though P's are.
- **Exact fix:** add an analogue for K₂O or document why K stratification is intentionally omitted.
- **Positive regression:** surface K₂O raises a K stratification field consumed by `soilMemoryYieldFactor`.
- **Negative regression:** incorporated K leaves the field unchanged.
- **Re-verified:** `crop-operations.ts:615-628` (source-verified). Additional scope: the P stratification call passes `surfaceApplied: true, tillage: false` unconditionally, so even an incorporated P application is booked as surface placement.

## PK-3 (Low, corrected) No standing P/K sufficiency or runoff alert
- **Evidence class:** source-verified.
- **Where:** a pool-threshold alert does exist: `nutrient:status:<field>` fires when erosion > 0 or soil P > 12 or soil K > 90 kg/ha and names `get_nutrient_status` ([[../../../src/farmbench/engine/observe-alerts.ts]]:1149-1161). The P/K runoff figure is a status field ([[../../../src/farmbench/engine/observe-views.ts]]:2197-2207), and no alert consumes the computed runoff or a Liebig sufficiency projection.
- **Why it matters:** an agent gets a crude pool-threshold advisory, not a loss or shortage projection, so it must poll status to notice actual runoff or deficiency.
- **Correction (enhancement pass):** the original claim "`buildObservation` emits no P/K advisory" is false (`observe-alerts.ts:1149-1161`); the remaining gap is that the advisory is threshold-based and does not use runoff or sufficiency.
- **Exact fix:** emit an alert when computed runoff exceeds zero or Liebig P/K sufficiency projects below a threshold, naming `fertilise_field`.
- **Positive regression:** high-P field after heavy rain raises an alert.
- **Negative regression:** a balanced field stays quiet.

## PK-5 (Low) No P/K over-application penalty beyond runoff

- **Evidence class:** source-verified.
- **Where:** no burn/carryover term for P/K; `nitrogenFruitSetFactor` is N-only ([[../../../src/farmbench/engine/crop-nutrients.ts]]:92-110).
- **Why it matters:** the 300 lb/ac cap is the only bound; excess is otherwise only lost to runoff.
- **Exact fix:** add a bounded P/K excess penalty (e.g., salt index / antagonism) in `applyCropNutrientUptake`.
- **Positive regression:** 300 lb/ac P₂O₅ reduces quality versus a banded rate.
- **Negative regression:** banded rate → no penalty.
- **Re-verified:** `crop-nutrients.ts:92-125` (the function ends at 125; cited range was 92-110), `nutrient-timing.ts:418-449` (source-verified).

## PK-6 (Low) No P/K window gate or duplicate guard

- **Evidence class:** source-verified.
- **Where:** `createFertilizerWorkOrder` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1190); only inventory reservation bounds repetition (registry-work-orders.ts:1603-1629).
- **Why it matters:** a retried call is a second real application; P/K have no stage cutoff.
- **Exact fix:** add a duplicate-open-order check or idempotency key; document the deliberate absence of a P/K window.
- **Positive regression:** identical second call → `DUPLICATE_ORDER`.
- **Negative regression:** an intentional second pass at a different stage → accepted.
- **Re-verified:** `registry-work-orders.ts:1190,1603-1629` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Low) Field-status runoff is computed without the managed-field gate that settlement applies
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-views.ts:2188-2207` calls `phosphorusPotassiumRunoffKgHa` directly for the `runoffPKgHa`/`runoffKKgHa` readout; the agronomy settlement only computes and applies runoff when `managedField` is true (`src/farmbench/engine/agronomy-field-weather.ts:157-160,357-374`), and `runoffForField` itself returns `{0,0}` for unmanaged fields (`src/farmbench/engine/soil.ts:1392-1397`).
- **Why it matters:** on a bare opening field (no stand, residue or erosion record) `get_field_status` can display a positive runoff figure while the tick applies zero loss. The agent sees an impact that never reaches the soil pools, which is a misleading observation and inflates the apparent worst-case penalty.
- **Exact fix:** gate the observe-views computation with the same managed-field predicate (or call `runoffForField`), so displayed and settled runoff share one authority.
- **Positive regression:** bare field with high P and rain → status runoff equals 0, matching the settlement.
- **Negative regression:** cropped field with high P and heavy rain → status runoff is non-zero and equals the applied loss.

## Enhancement pass summary

- PK-1: Confirmed, Medium kept.
- PK-2: Confirmed, Low kept; scope expanded (P stratification is always booked as surface).
- PK-3: Corrected, Low kept; a pool-threshold alert exists (`observe-alerts.ts:1149-1161`), the runoff/sufficiency projection does not.
- PK-4: Confirmed, Medium kept (economics not evidenced).
- PK-5: Corrected, Low kept; cited line range fixed to `crop-nutrients.ts:92-125`.
- PK-6: Confirmed, Low kept.
- NEW-01: New Low (status runoff bypasses the managed gate).
- Counts: confirmed 4, corrected 2, invalidated 0, new 1.
