# Gate 4 — Propagating

**Verdict: Partial** (source-verified)

**Working propagation:**

- **Shared-bin moisture spread** — `binMixingSpoilageShare(spreadPct)` returns `min(0.25, (spread − limit) × 0.04)`; `binSpoilageLossBu` adds `binMixingSpoilageLoss` on top of baseline; the Night pass computes the spread from co-located lots' pre-shrink moistures and applies it to each lot (`market-system.ts`, `drying.ts`).
- **Co-stored risk** — `applyCoStoredRiskIndexesNight` bearings `coStoredMateRiskIndexes`; `coStoredContagionUplift` (share `CO_STORAGE_CONTAGION_SHARE`) heats neighbours; moving the wet lot costs `CO_STORAGE_ISOLATION_COST_CENTS`.
- **Grade propagation to buyers** — `effectiveGradeForLot` and `settledLotPriceCents` read persisted `donRiskPct`/`germinationPct`/`moisturePct`/`grade` at every outlet, so a downgraded lot reaches the lower price path at spot, elevator, direct and feed.
- **Stubble/straw residue** — `isStubbleCrop` / `straw_yielding` compute `harvestResidueKgHa` (×0.9) and `recoveredStrawKg` (×0.85); residue is added to `field.residueKgHa` with carry `0.2` from the prior year (`crop-completion-harvest.ts` lines 1695–1745, 481–541).
- **Field history** — `withHarvestHistoryOncePerCropYear` writes the harvested row so rotation pressure sees the crop next season.

**Gap:** the cereal→barley Fusarium route does **not** propagate into the DON settlement (F2). `cropWeatherStress` computes `inoculum` as `(field.fieldHistory ?? []).filter(r => r.cropId === stand.cropId).length / 3` — only same-crop history counts. Although `ROTATION_PATHOGEN_HOST_GROUPS` now groups `winter_wheat` and `barley` under `sorghum_small_grain` and `fieldDiseasePressureFromState` writes a rotation pressure into `field.cropQuality.diseasePressure`, the harvest DON block reads `stand.infectionPressure` (from `cropWeatherStress`), so a preceding wheat does not raise `donRiskPct` or `fusariumRejected`. That makes the documented "Fusarium pressure carries across rotation" partially unrealised.

Secondary: the `field.cropQuality.diseasePressure` written by `harvestQualityOverlay` has no settlement consumer (F9).
