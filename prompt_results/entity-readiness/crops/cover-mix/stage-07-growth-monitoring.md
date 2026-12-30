# Stage 7 — Growth and monitoring

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified |
| Daily GDD and stage | `phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd`; `agronomy.ts#advanceCropStandTick` (live per-day authority) | source-verified |
| Test-only alternative | `phenology.ts#advanceStandDayWithClimate` (test-only per prompt note) | source-verified |
| Effective GDD / photoperiod | `phenology.ts#effectiveGddForDay`, `#photoperiodFactor`; only winter_wheat is light-sensitive | source-verified |
| Biomass production stage-gated | `phenology.ts#coverMixBiomassKgHa` (GDD fraction × planting fitness, 0 when failed) written to `field.forageKgHa` in `agronomy.ts` (around 2092) | source-verified |
| Stage vocabulary | `phenology.ts#coverMixStageForStand`: interseeded → emergence → vegetative_biomass → winter_dormancy → spring_regrowth → terminated (calendar-banded) | source-verified |
| `get_field_status` publishes population | `establishmentBlockFor` (populationFactor, emerged/target plants, band) | source-verified |
| `get_field_status` publishes biomass/N credit/stage/window | whole-field `coverMix` block (observability.ts ~1168) | source-verified |
| Zoned stand biomass | **not computed** — `coverMixBiomassKgHa` only runs on `field.cropStand` (agronomy.ts ~2092); `advanceAllZones` has no cover_mix biomass branch | source-verified |
| Next enabling tool | `nextTool: 'terminate_crop'`, `enablingTool`, `harvestMeans: termination_or_grazing` | source-verified |

## Trace

- **Engine:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` per tick → `advanceCropStandTick` → `coverMixBiomassKgHa` → `forageKgHa`.
- **Observation:** `get_field_status` (whole-field), `get_observation`, `get_field_status` zone rows (stage only).
- **Persisted state:** `stand.gddAccrued`, `stand.gddTarget`, `stand.stage`, `stand.plantingFitness`, `field.forageKgHa`.
- **Scheduler/Night:** agronomy system registers in `systems.ts#createStandardSystems`; runs each tick.
- **Ledger/NAV:** none.

## Gaps

- Zoned cover_mix (the default opening scenario) has no biomass accumulator and no `coverMix` observation block (F5).
- `get_field_status` has no per-species population (F11).
- `get_crop_guide` stages disagree with the cover-mix stage vocabulary (F12).
- `waterStressKyDiagnostics` returns ky 0 for cover_mix (F6).

**Verdict: Partially functional.** Growth and monitoring are solid for whole-field stands and absent for the default zoned stand.
