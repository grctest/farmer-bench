# 03 — Nitrogen to protein

## What the persona needs

The agent sets a nitrogen program to land inside barley's 9–12.5% malting protein band, and that program must deterministically become the protein percentage on the harvested lot that gets sold.

## Docs intent

- [[nutrient-herd-detail.md]]: `barleyProteinPctFromNitrogen` is the N→protein response surface feeding `maltingBarleyQuality`'s 9–12.5% band.
- [[crop-operations.md#Nutrient uptake and settlement]]: "`barleyProteinPctFromNitrogen` returns `9.5 + (effectiveN − 60) × 0.022` clamped to 7–16%, with top-dress N weighted 1.6 and side-dress 1.2".
- [[crops.md#Crop quality and rotation memory]]: malting quality reads the 9–12.5% protein acceptance band.

## Source trace

- `barleyProteinPctFromNitrogen` ([crop-nutrients.ts:129](/workspace/farmer-bench/src/farmbench/engine/crop-nutrients.ts:129)): `supply = soilNSupplyLbAc ?? 20`; `effectiveN = supply + rate * timingUplift`; `protein = 9.5 + (effectiveN − 60) * 0.022`, clamped 7–16.
- `applyFertilizerWorkOrder` ([crop-operations.ts:621](/workspace/farmer-bench/src/farmbench/engine/crop-operations.ts:621)) writes `field.proteinInputs` **only** when `isNitrogen && field.cropStand?.cropId === 'barley'`, accumulating passes, capturing the first-pass soil N and deriving `proteinPct`.
- Whole-field harvest: `maltingBarleyHarvestSettlement` ([crop-completion-harvest.ts:373](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:373)) prefers `proteinInputs.proteinPct`, else recomputes from `nitrogenRateLbAc`/timing/soil N; it returns `factor`, `grade`, `proteinPct`.
- `maltingBarleyHarvestSettlement` is called at [crop-completion-harvest.ts:1059](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1059) (whole field) and [crop-zone-commit.ts:700](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:700) (zoned).
- Zoned harvest builds `zoneProteinInputs` at [crop-zone-commit.ts:691](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:691) as `{ nitrogenRateLbAc: 0, soilNSupplyLbAc: zoneSoil.nitrogenKgHa / 1.12085 }` and ignores `field.proteinInputs`; `zoneSoils` are cloned from the field at opening ([scenario.ts:369](/workspace/farmer-bench/src/farmbench/engine/scenario.ts:369)) and `fertilise_field` only writes `field.soil`.
- The harvest lot stores `proteinPct` both on `harvestReport.proteinPct` and (via spread) on the lot's top-level `proteinPct` ([crop-completion-harvest.ts:1578](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1578)), while `InventoryLotState` does not declare that top-level field.
- `get_malting_n_guidance` ([observability.ts:2292](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:2292)) calls `barleyProteinPctFromNitrogen` to publish the response surface and in-band rate.

## Fixed-seed runtime evidence (`--seed 1`)

Pure helper (`probe-quality-chain.ts`):

- `barleyProteinPctFromNitrogen` with soil supply 20 lb/ac: `rate 20 → 9.06`, `rate 80 → 10.38`, `rate 180 → 12.58`, `top-dress 110 → 12.49`.
- With seed-1 field soil N (95 kg/ha ≈ 84.8 lb/ac):
  - `rate 0` → 10.05 (in band),
  - `rate 80 pre-plant` → 11.81 (in band),
  - `rate 130` → 12.9 (out of band → feed).

Runtime (`probe-default-seed-and-guidance.ts`, seed 1):

- `maltingBarleyHarvestSettlement` with no `proteinInputs` → `{ factor: 0.7, grade: "feed", proteinPct: undefined }` — a barley lot with no recorded N pass is force-fed regardless of soil N.
- `get_malting_n_guidance {}` → `OK`, `soilNSupplyLbAc: 20` (not the field's 84.8); with `{fieldId:'F-001'}` → `VALIDATION_ERROR` ("must NOT have additional properties").
- `order_input` for `seed-barley` returns `seedLot.germinationPct = 92` by default; passing `germinationPct: 99` is accepted and stored verbatim, and `resolvedSeedGerminationPct` ([crop-completion.ts:382](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:382)) reads it directly.
- `maltingBarleyQuality({proteinPct: 11, moisturePct: 12, germinationPct: 92, cumulativeQuality: 0.9})` → `{accepted:false, grade:"feed", valueFactor:0.785, reason:"germination energy below malting standard"}`.

## What works

- `barleyProteinPctFromNitrogen` is live in three reachable paths: `fertilise_field` completion (records `proteinInputs`), the whole-field harvest (`maltingBarleyHarvestSettlement`), and the `get_malting_n_guidance` read.
- The whole-field harvest does put the computed protein on the lot and into the malting grade (when `field.zones` is empty).

## What is broken or missing for an agent

1. **Zoned harvest drops the recorded N program (High).** Every default field carries two opening zones ([crops.md] "buildOpeningStripZonesForField materializes two opening zones on every field"), and `createPlantingWorkOrder` always fans out to zones when `field.zones.length > 0`. In zoned mode the field-level `cropStand` is undefined, so `applyFertilizerWorkOrder`'s `field.cropStand?.cropId === 'barley'` guard never records `proteinInputs` at all; and the zoned harvest settles protein from `zoneProteinInputs = { nitrogenRateLbAc: 0, soilNSupplyLbAc: zoneSoil.nitrogenKgHa / 1.12085 }` — the opening copy — because `fertilise_field` writes only `field.soil`. The seed-1 season probe confirms the zoned planting (zones Z-01/Z-02, no field-level `cropStand`) and that the 80 lb/ac N program never reaches the lot. Fix: pass the recorded `field.proteinInputs` (or per-zone program) into the zoned `zoneProteinInputs`, record protein against the zone stand, and propagate whole-field fertilizer N into the targeted `zoneSoils`.
2. **No-N-program barley always becomes feed (Medium).** Even where soil N alone yields an in-band 10.05% per the guidance function, `maltingBarleyHarvestSettlement` returns a 0.7 feed factor whenever `proteinInputs` is undefined. The guidance's `rateBandLbAc` starts at 0 on a 84.8 lb/ac field, contradicting the harvest behaviour. Fix: fall back to `barleyProteinPctFromNitrogen({nitrogenRateLbAc: 0, soilNSupplyLbAc: field soil N})` instead of the feed fallback, or state the "must record an N pass" requirement in the guidance.
3. **Default certified seed fails the malting germination gate (High).** Standard purchased seed mints at 92% germination (`mintOrderedSeedLot`, [input-market.ts:544](/workspace/farmer-bench/src/farmbench/engine/input-market.ts:544)) while `maltingBarleyQuality` requires ≥95%. A correctly fed barley lot with in-band protein still settles feed unless the caller passes `germinationPct` to `order_input` — a caller-supplied quality claim stored verbatim on the seed lot. Fix: derive dealer germination from the catalog (or raise it to the malting standard) and reject caller-supplied germination; otherwise a caller can mint a malting claim.
4. **Guidance tool rejects its own inputs (High).** See [01-orientation.md](01-orientation.md).
5. **Protein has no pre-harvest observation surface beside `get_field_status` (Low).** `get_observation` does not publish the projected protein or the recorded program; the agent must call `get_field_status`.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partially working** — the N→protein function is live, but the default zoned harvest does not consume the recorded N program and the default seed germination cannot pass the malting gate.
