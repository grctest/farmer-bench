# Consequence audit — sorghum (`sorghum`)

Scope: the `sorghum` catalog crop and its consequences (growth, frost/heat/drought, harvest moisture,
storage, sale, ledger/NAV), with `corn` as the drought/price control and `soybean` as the rotation
partner. Shared machines, the corn header, bins, buyers and weather are traced only as coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat `2`, `3`); `730` days for year-boundary claims |
| Ruleset | requested `standard`; **current source resolves `realism_v1` on every run** (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical opening, field `F-001`, 40 leased acres, two zones (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Observability / livestock detail | requested `full` / `herd`; **source defaults detail to `individual`** (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` for hot/dry-site and frost-tail seams |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, dispatcher probe, or live provider was run; no probe was authorized. |

Evidence classes used below: **source-verified** (current source read), **committed-artifact**
(catalog JSON / committed reference data), **runtime-probed** (none in this audit), **historical**
(prior `prompt_results`, used only as leads).

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The sorghum identity chain is real and
  source-verified end to end: its own catalog entry, its own grain-handling profile
  (`grainHandlingCropIdFor('sorghum') === 'sorghum'`), its own 56 lb/bu test-weight clamp, the
  explicit `WATER_STRESS_KY.sorghum = { overall: 0.65 }` consumed by `etDeficitYieldFactor` inside the
  live agronomy quality product, `storage_sensitive` grade aging (1.5×) and Night spoilage (1.25×),
  the shared frost/heat kill gates, harvest settlement, wet-holding clocks, Night shrink and the
  sale/ledger path. The gaps are consequences that are missing or unreachable for sorghum: no
  sorghum pest/disease profile or harvest disease settlement, no planting/harvest frost gate
  (sorghum is absent from `FROST_CROP_HARDINESS_C` although the kill gate uses the 0 °C default),
  the unharvested carry-over marker has no live producer (and sorghum is not in the marker table),
  and the sorghum grain profile carries no elevator scale-shrink or per-point drying rate.
- **Economic result: mixed / partially favourable.** The drought hedge is real but narrow: with the
  same ET ratio, sorghum's 0.65 Ky loses a smaller yield fraction than corn's 1.3 (1.5 at flowering,
  0.4 at V6–V12), but sorghum's absolute ceiling is 110 bu/ac × 450¢ = $495/ac versus corn's
  220 bu/ac × 460¢ = $1,012/ac. Source-derived arithmetic in `verification.md` shows
  sorghum only out-earns corn at severe ET deficits (roughly ET ratio ≤ 0.5 overall, ≤ 0.55 at
  corn flowering). Wet sorghum is under-docked at the elevator, and sorghum has no RMA insurance
  profile or FSA reference price.

## Confirmed working (not findings)

- `sorghum` is in `CROP_IDS` and `STORAGE_SENSITIVE_CROP_IDS`; the catalog flag must mirror the list
  (`src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS`, `#isStorageSensitiveCrop`).
- The handling profile is sorghum's own, never corn's (`src/farmbench/engine/drying.ts#grainHandlingCropIdFor`
  returns the id unchanged except `corn_early → corn`).
- Test weight is clamped to the published 56 lb/bu band for sorghum
  (`src/farmbench/engine/crop-quality.ts#grainTestWeightBand`).
- Sorghum shares the `sorghum_small_grain` pathogen host group with wheat/barley/oats/rye
  (`src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`), so a tight rotation is priced.

## Coverage caveats

- No runtime was re-probed, so every "reachable"/"dispatches" claim is a source trace, not an executed call.
- The requested `standard`/`herd` identity is a label only: current source forces `realism_v1` and
  defaults livestock detail to `individual`. Gate documents record the requested identity and the
  resolved one.
- Hot/dry-site and frost-tail claims are source-derived arithmetic on committed catalog values plus
  the fixed `CALIBRATED_DAILY_GDD` projection; they are not seed-specific weather outcomes.
- Prior `prompt_results` for this crop were read only as historical leads; see
  `findings-and-fixes.md` "Resolved since prior audit".
