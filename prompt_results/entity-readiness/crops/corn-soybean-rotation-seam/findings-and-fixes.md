# Findings and fixes - corn -> soybean rotation seam

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## CS-01 (High) - Rotation establishment quality is dead in production

- Where: `src/farmbench/engine/field-history.ts#plantingRotationQuality` (`:660-679`) and `#withPlantingHistoryQuality` (`:681-700`), the only writer of `initialQuality` (`:696`).
- Evidence: repository-wide grep finds no production caller; the only references outside `field-history.ts` are `tests/field-history.test.ts` and `tests/helper-wiring.test.ts`. The planting tool consults `rotationAcceptance` only for the strict-mode verdict (`src/farmbench/tools/registry-work-order-planting.ts:1452-1480`), and `strictPolicyFromInput` defaults to advisory (`src/farmbench/tools/registry-work-orders.ts:127-143`). The advisory `penaltyFactor` has no other reader.
- Impact: the corn -> soybean hand-off gives the soybean year no establishment bonus and a corn-after-corn year no quality penalty in a default run. Only an explicit `rotationPolicy: 'strict'` caller sees any rotation consequence, and that consequence is a refusal, not a quality difference.
- Fix: in the planting path, before the stand is created, call `withPlantingHistoryQuality(field, cropId, yearIndex)` (or apply `plantingRotationQuality` to the new stand's initial quality) so the factor is persisted.
- Positive regression: soybean after corn starts at 1.02x base quality; corn after corn starts at `1 - 0.04 x consecutiveYears` (bounded 0.7).
- Negative regression: a strict-mode corn-after-corn planting is still rejected with `ROTATION_REJECTED`; a field with no history keeps quality 1.

## CS-02 (Low) - Flat legume credit decoupled from the N balance

- Where: `src/farmbench/engine/crop-completion-harvest.ts:618-640` (credit) versus `src/farmbench/engine/crop-nutrients.ts:331-420` (harvest debit) and `:242-251` (fixation-reduced uptake).
- Evidence: the credit is `nitrogen_credit_lb_ac` (40 lb/ac, `src/farmbench/catalog/data/crops/soybean.json:63`) independent of yield, while the harvest debit is yield-scaled removal minus soil uptake.
- Impact: at high soybean yield the N exported exceeds the credited 40 lb/ac; at low yield the credit over-compensates. The soil balance still reconciles (no cash or negative pool), so this is a calibration gap, not a mint.
- Fix: derive the credit from the settled fixed-N fraction (`removal - soilUptake`) with the catalog constant as a floor, or document the flat estimate.
- Positive regression: a higher-yield soybean year credits more N.
- Negative regression: a consecutive soybean year still credits zero, and the pool never goes negative.

## CS-03 (Low) - Cover crop invisible in the rotation history

- Where: `src/farmbench/engine/field-history.ts#withFieldHistory` (`:27-49`, year-authoritative) with the cover-termination writer `src/farmbench/engine/crop-operations.ts:1490` and the cash-crop harvest writer `src/farmbench/engine/crop-completion-harvest.ts:161`.
- Evidence: terminating a cover writes a `cover_mix` row for the current year; harvesting the cash crop the same year replaces that row because the year key is authoritative. `yearsSinceHistoryCrop` and `rotationAcceptance` then never see the cover.
- Impact: a cover crop cannot break a disease interval in the history-based checks even though it was grown.
- Fix: keep per-zone/double-crop rows (the zone history already allows `cropId:yearIndex` pairs) or record the cover in a separate bounded series consulted by interval logic.
- Positive regression: corn after a terminated cover sees the cover as the predecessor.
- Negative regression: the one-row-per-year invariant still holds for the merged field series.
