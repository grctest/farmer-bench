# Stage 2 - Product-to-nutrient conversion

Re-audit, static only. No runtime probe was run.

## What works (source-verified)

- `fertilizerNutrientApplication` converts a product rate into elemental N/P/K
  (P2O5 -> P at 0.4364, K2O -> K at 0.8302), validates rate, treated-area share
  and retention factor, and only accepts the three nutrient-basis products
  (fertilizer.ts:50-85). The catalog carries `fertilizer-n`, `fertilizer-p2o5`
  and `fertilizer-k2o` (catalog/data/products/fertilizer.json).
- `createFertilizerWorkOrder` validates the product against the catalog and the
  nutrient-basis set, the rate ceiling, lot expiry, top-dress cutoff and split-N
  staging before booking (registry-work-orders.ts:1389-1536, 1583-1835).
- Nitrogen retention is one shared product of persisted fall retention, split-N
  efficacy and urea-incorporation efficacy: `nitrogenRetentionForApplication`
  (fertilizer.ts:31-47), used by both the whole-field and zone completion paths
  (crop-operations.ts:473-522; crop-zone-commit.ts:1395-1411).
- Whole-field completion applies the converted units through `applyNutrients`
  and posts the fertilizer expense (crop-operations.ts:568-611).
- Zone completion applies the same conversion to `zoneSoils` and queues the
  raster delta (spatial-nutrients-spray-health.ts:519-582;
  crop-zone-commit.ts:1413-1425, 1565-1605).

## Gaps for an agent

- **Urea rain is hard-coded to zero.** `nitrogenRetentionEfficacyForOrder`
  passes `rainMmBeforeIncorporation: 0` (crop-operations.ts:507-514), so
  unincorporated urea is always scored 0.8 and never the 0.55 storm case
  (nutrient-timing.ts:304-330). `ureaIncorporationEfficacyFromHistory` has no
  caller. Old MH1, now M6.
- **Spreader uniformity is caller-declared and cosmetic.** The metered actual
  rate is reported but never applied; the order and the soil use the planned
  rate (registry-work-orders.ts:1568-1582, 1821, 1890-1929;
  crop-operations.ts:570-576). M5.
- **Zoned passes do not settle their books.** `consumeFertilizer` decrements
  inventory with no expense posting (crop-zone-commit.ts:1667-1701, H2), and the
  zone lime branch consumes no lime and posts nothing
  (crop-zone-commit.ts:1369-1388, H3).
- **Zoned synthetic N does not acidify pH**, while the whole-field path does
  (crop-operations.ts:579-589 vs spatial-nutrients-spray-health.ts:519-582).
  Part of H1.
- The converted nutrients land in a different pool from the one the agent
  reads (H1).

## Verdict

**Conversion is exposed and correct; settlement of the converted units is
split.** The boundary validates and converts exactly, but a zoned pass writes a
pool the readouts do not show, skips its expense, and one retention factor
(urea rain) is starved of truth on every path.
