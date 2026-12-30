# Gate 03 — Progressive and bounded

**Verdict: Partially functional.**

The thermal biomass curve, N credit scaling, seedbank clamp and grazing
floor/rest bounds exist and are integer-bounded. However the 5,000¢/ac service
credit and the 0.85 seedbank suppression do **not** scale with biomass or seed
set, so a failed or late-seeded stand receives the same service credit as a
healthy one.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool | `plant_field`, `terminate_crop`, `graze_cover_crop`, `plant_intercrop` |
| Handler | `applyCoverTermination` (`crop-operations.ts`), `grazeCoverCrop` / `terminateIntercrop` (`intercropping.ts`) |
| Engine mutation | `coverMixBiomassKgHa`, `coverMixGddFraction`, `applyNutrients`, `advanceWeedSeedbank`, `residueKgHa` |
| Scheduler / Night caller | `agronomy.ts` (per-tick GDD, biomass, `advanceWeedSeedbank`) |
| Persisted state | `field.cropStand.gddAccrued`, `field.forageKgHa`, `field.soil.nitrogenKgHa`, `field.weedSeedbank`, `field.residueKgHa`, `ledger` |
| Observation | `coverMix.gddFraction`, `coverMix.forageKgHa`, `coverMix.stage` |
| Recovery | `terminate_crop` (late), `graze_cover_crop` (bounded) |
| Buyer gate | none (unsellable) |
| Ledger / NAV | service credit `5,000 × field.acres` (flat, once per field-year) |
| Evidence class | `source-verified` |

## Bounds and clamps (source-verified)

- **GDD**: catalog `gdd = { base_c: 0, upper_c: 25, to_maturity_c_days: 750 }`.
  `coverMixGddFraction` clamps `gddAccrued / gddTarget` to `0..1`.
- **Biomass**: `COVER_MIX_FULL_BIOMASS_KG_HA = 6178`;
  `coverMixBiomassKgHa(stand) = round(6178 × fraction × fitness)` with fitness
  clamped to `0..1`; `'failed'` stand returns `0`.
- **N credit (whole-field)**: `round(38 lb/ac × 1.12085 × biomassFraction)`
  kg/ha into `applyNutrients`; `biomassFraction` clamped `0..1`. Full credit =
  `42.6 kg/ha`.
- **Residue**: `field.residueKgHa + round(biomassKgHa × 0.6)`.
- **Seedbank**: `advanceWeedSeedbank` clamps to `0..1`, daily growth
  `escaped ? 0.06 : 0.01`, control `-0.18`, cover `-0.05`, scaled by `days`
  (agronomy uses `days: 1 / AGRONOMY_TICKS_PER_DAY`). On termination
  `weedSeedbank = old × 0.85`.
- **Grazing**: floor `800 kg/ha`; consumption
  `min(available − 800, 25 kg/head/day × head × days)`; cost
  `max(1, round(consumedKgHa × 0.4))` cents; rest `21 days`; max `8` records.
- **Service credit**: **not bounded by biomass** — `5,000 × field.acres` whenever
  `isCoverMix && !coverCreditAlreadyPosted` (F3).
- **Seedbank multiplier**: fixed `0.85` regardless of `biomassFraction` or
  `seedSet` (F4/F5).

## Verdict rationale

- Progressive decay/growth exists for biomass and N.
- The headline economic credit is a flat constant, so the "delayed degradation"
  requirement (late seeding / poor establishment reduces the service legacy)
  is **refuted** for the 5,000¢/ac credit and for the weed-suppression factor.
