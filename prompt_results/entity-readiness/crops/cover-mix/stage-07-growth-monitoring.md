# Stage 7 — Growth and monitoring

**Result: partially functional** (stand advance and GDD/biomass/stage helpers are
live and published for a whole-field stand; the interseeded companion is invisible
to the cover-mix bulletin in `get_field_status`).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| Stand creation / per-day authority | `src/farmbench/engine/phenology.ts#createCropStand`, `#advanceCropStandTick` (live), `#advanceStandDayWithClimate` (test-only alias) | source-verified |
| GDD / stage helpers | `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#effectiveGddForDay`, `#photoperiodFactor`, `#solarGddModifier` | source-verified |
| Cover-mix biomass from own thermal time | `src/farmbench/engine/phenology.ts#COVER_MIX_FULL_BIOMASS_KG_HA`, `#coverMixGddFraction`, `#coverMixBiomassKgHa` | source-verified |
| Cover-mix observation stages (interseeded → … → terminated) | `src/farmbench/engine/phenology.ts#CoverMixStage`, `#coverMixStageForStand` | source-verified |
| Nightly biomass write into `field.forageKgHa` for a cover_mix stand | `src/farmbench/engine/agronomy.ts` (lines 2057–2065) | source-verified |
| `get_field_status` cover-mix bulletin | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (lines 1122–1163) | source-verified |
| `get_intercrop_status` publishes intercrop age/forage/N/termination eligibility | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (order 154) | source-verified |
| Observation builder / field view | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` (coverMix view at lines 3441–3450) | source-verified |

## Complete trace

- **Exposed/Reachable:** `get_field_status` (phase `*`, read-only) and
  `get_intercrop_status` (phase `*`, read-only) are registered once each and
  provider-visible.
- **Executed:** per tick `createAgronomySystem` → `advanceCropStandTick` →
  `stageForStandGdd`; cover_mix stand biomass is recomputed from
  `gddAccrued/gddTarget × plantingFitness × 6,178 kg/ha` and written to
  `field.forageKgHa`. No combine path is involved.
- **Effective:** the bulletin reports `forageKgHa`, `nitrogenCreditPotentialLbAc`
  (38 × GDD fraction), `serviceCreditCents` (5,000 × acres), `stage` from
  `coverMixStageForStand`, `terminationWindow` (days 60–151), `nextTool:
  'terminate_crop'`, `unsellable: true`, `harvestMeans`, `economicLoop`, and the
  posted-year watermark when present. `intercropAlerts` publishes a
  not-yet-terminated cover with `terminate_intercrop` as enabling tool.
- **Ledger/NAV:** observation is read-only; nothing settles here.
- **Repeatable:** stage/biomass are pure functions of persisted stand state.

## Findings

- **CM-03 (Medium):** the `coverMix` bulletin is produced only when
  `field.cropStand?.cropId === 'cover_mix'` (`observability.ts` line 1124). A field
  interseeded through `plant_intercrop` has an `intercrop` record and **no**
  `cropStand`, so `get_field_status` publishes none of the biomass, N-credit
  potential, stage, termination window or next-tool disclosures for it — exactly
  the persona's path. `get_intercrop_status` partially compensates (age, forage,
  flat N credit, termination eligibility) but does **not** publish the termination
  window, service credit, GDD fraction, or "unsellable / harvest means"
  disclosures. Fix: derive the bulletin from either source and set `nextTool:
  'terminate_intercrop'` for the companion case.
- The `harvest`-explain/yield-limiter block for cover_mix is skipped by design
  (`observe-views.ts` line 2979) — correct, because cover mix has no graded lot.
