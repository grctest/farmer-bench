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

## PK-4 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence of calibration).
- **Where:** provisional sufficiency magnitudes ([[../../../lat.md/nutrient-herd-detail.md]]:19); no committed P/K response benchmark.
- **Why it matters:** profitability of applying P/K cannot be established from source, and one seed would not establish it.
- **Exact fix:** add a committed fixed-seed P/K response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** committed report reproduces net return for seed 42.
- **Negative regression:** unfertilized control returns less by the documented margin.

## PK-2 (Low) No K stratification/placement memory

- **Evidence class:** source-verified.
- **Where:** stratification is updated only for `fertilizer-p2o5` ([[../../../src/farmbench/engine/crop-operations.ts]]:618-626).
- **Why it matters:** K placement effects are not represented even though P's are.
- **Exact fix:** add an analogue for K₂O or document why K stratification is intentionally omitted.
- **Positive regression:** surface K₂O raises a K stratification field consumed by `soilMemoryYieldFactor`.
- **Negative regression:** incorporated K leaves the field unchanged.

## PK-3 (Low) No standing P/K sufficiency or runoff alert

- **Evidence class:** source-verified.
- **Where:** runoff is only a status field ([[../../../src/farmbench/engine/observe-views.ts]]:2197); `buildObservation` emits no P/K advisory.
- **Why it matters:** an agent must poll status to notice loss or shortage.
- **Exact fix:** emit an alert when runoff exceeds zero or Liebig P/K sufficiency projects below a threshold, naming `fertilise_field`.
- **Positive regression:** high-P field after heavy rain raises an alert.
- **Negative regression:** a balanced field stays quiet.

## PK-5 (Low) No P/K over-application penalty beyond runoff

- **Evidence class:** source-verified.
- **Where:** no burn/carryover term for P/K; `nitrogenFruitSetFactor` is N-only ([[../../../src/farmbench/engine/crop-nutrients.ts]]:92-110).
- **Why it matters:** the 300 lb/ac cap is the only bound; excess is otherwise only lost to runoff.
- **Exact fix:** add a bounded P/K excess penalty (e.g., salt index / antagonism) in `applyCropNutrientUptake`.
- **Positive regression:** 300 lb/ac P₂O₅ reduces quality versus a banded rate.
- **Negative regression:** banded rate → no penalty.

## PK-6 (Low) No P/K window gate or duplicate guard

- **Evidence class:** source-verified.
- **Where:** `createFertilizerWorkOrder` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1190); only inventory reservation bounds repetition (registry-work-orders.ts:1603-1629).
- **Why it matters:** a retried call is a second real application; P/K have no stage cutoff.
- **Exact fix:** add a duplicate-open-order check or idempotency key; document the deliberate absence of a P/K window.
- **Positive regression:** identical second call → `DUPLICATE_ORDER`.
- **Negative regression:** an intentional second pass at a different stage → accepted.
