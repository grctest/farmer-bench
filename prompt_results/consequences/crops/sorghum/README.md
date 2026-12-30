# Consequence audit — sorghum

Static, source-first consequence audit for `prompts/consequences/crops/06-sorghum.md`.
Re-derived from the current tree on 2026-12-29.

## Scope and coverage

Audited `sorghum` and its corn / soybean-rotation couplings: catalog identity,
planting window and late-planting pricing, frost kill and frost-escape projection,
the explicit `WATER_STRESS_KY` `sorghum:{overall:0.65}` curve vs corn's `1.3`,
heat above the 38 °C ceiling, harvest/grain-moisture grading, storage spoilage
and grade aging, the elevator and direct sale paths, ledger/NAV settlement,
observation/alerting and replant recovery. Shared machines, the corn header,
bins and buyers are treated as coupling paths only.

## Run identity

Runtime is **not re-probed** in this pass (operator authorization was not granted).
The following is the configured audit identity; every runtime field below is
recorded as configured, not observed:

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days; `730` days for year-boundary claims; `realism_v1` for hot/dry-site and frost-tail seams |

Opening scenario (`src/farmbench/engine/scenario.ts#buildStartingState`): single field
`F-001`, 40 acres, opening cash `10,000,000` cents, `createMarketState` seeded from
catalog crop base prices, so sorghum opens at its catalog `450 ¢/bu`
(`src/farmbench/catalog/data/crops/sorghum.json#base_price`) rather than the
`DEFAULT_PRICE_PROFILES` 500 fallback. The opening attaches explicit field zones
unconditionally (`scenario.ts` ~463/741), so the **zoned** plant/advance/harvest path is
the default path for a planted sorghum stand.

## Evidence classes used

- **source-verified** — read from the current source tree at the cited file/symbol.
- **source-derived** — arithmetic evaluated directly against pure source functions
  (`dailyWeather`, `gddForDay`, `etDeficitYieldFactor`, `calibratedPlantingYieldFactor`,
  `frostEscapeProjectionFor`) without a public-dispatcher dispatch.
- **committed-artifact** — read from a committed JSON catalog / manifest in `src/…/data/`.
- **runtime-probed** — none in this pass.
- **historical** — prior `prompt_results/` only.

## Overall verdict

**Partially functional** (technical support, source-verified).

- **Technical support: Partially functional.** The core consequence chain exists:
  planting window + late slope + final-planting void factor on the whole-field path,
  frost kill at sorghum's +2 °C hardiness, the explicit 0.65 Ky drought curve consumed
  by `etDeficitYieldFactor` on the whole-field path, flowering heat above 38 °C,
  wet-harvest loss and grade, `storage_sensitive` Night shrink/aging, per-stage quality
  compounding, ledger/NAV settlement and year-boundary persistence.
- **Material gaps:** (1) the default opening uses field zones, and the zoned daily
  quality path never applies the Ky ET-deficit curve or water-stress telemetry, so the
  drought hedge is not consumed biologically on default zoned sorghum; zone planting also
  skips the calibrated late tiers and final-planting void; (2) sorghum's elevator drying
  fee and scale-shrink bands are `null`, so 14–18 % wet sorghum receives no per-point
  dock or shrink; (3) sorghum has no `REPLANT_TRIGGERS` row and no default target
  population, so thin-stand replant advice is unreachable; (4) sorghum has no
  `PEST_PROFILES` row, so `infectionPressure` is always 0 and the disease settlement
  branch is bypassed; plus lower-severity test-weight clamps and a fixed-rate frost
  projection (see `findings-and-fixes.md`).
- **Economic result: Not verifiable in this pass.** No fixed-seed dispatcher probe was
  executed, so realised NAV and the drought-hedge P-vs-corn comparison are source-derived,
  not runtime-measured. Source arithmetic for seeds 1–3 shows a July 5 planting accrues
  ~1163–1179 GDD by Oct 31 against a 1235 GDD (0.95 × 1300) maturity gate, is in
  `grain_fill`, and is frost-killed by the first sub-2 °C night on Nov 1. The explicit
  Ky curve is verifiably shallower than corn's at equal ET deficit (0.65 vs 1.3 / 1.5).

## Evidence summary

| Check | Result |
|---|---|
| `WATER_STRESS_KY.sorghum.overall` | `0.65`; live via `waterStressCropIdFor('sorghum')` → `etWaterQualityFactor` → daily quality (whole-field path only) |
| Zoned daily quality | **Ky ET-deficit curve absent** — `qualityForZone` passes only `waterloggingStressFactor`; default opening uses zones |
| Zone planting pricing | uses legacy `plantingDateYieldFactor`; skips calibrated late tiers and final-planting void |
| Corn comparison | `corn.overall 1.3`, `VT_R1 1.5`; sorghum shallower at every stage |
| `grainHandlingCropIdFor('sorghum')` | resolves to `'sorghum'` (not corn) |
| Sorghum grain-handling profile | committed for `sorghum`; safe storage 13–13.5 %, test weight 56 |
| Sorghum elevator fee / shrink | **null** — `wetLotSettlementAdjustment` returns `unavailable` |
| Sorghum in `REPLANT_TRIGGERS` | **absent** |
| `frostEscapeProjectionFor` July 5 | now reports `frostRisk:true` (margin −4) thanks to run-day conversion; still fixed 12 GDD/day and fixed Oct 17 frost day |
| Sorghum in `PEST_PROFILES` | **absent**; `cropWeatherStress` returns `infectionPressure = 0` |
| `storage_sensitive` flag | mirrors `STORAGE_SENSITIVE_CROP_IDS` (1.25× shrink, 1.5× grade aging) |
| Late frost kill | reachable; Nov 1 `tMinC` −1.8/−2.1/−0.4 °C in seeds 1–3 kills a grain_fill stand |
| Runtime probe | not performed |

## Report contents

- [verification.md](verification.md) — source-derived checks, non-re-probe statement, year-boundary/replay assertions
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, regressions, resolved-since-prior
- [causal-chain-matrix.md](causal-chain-matrix.md) — one row per scenario
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)

## Coverage caveats

- Per contract, behavior was not re-probed with a fixed-seed public dispatcher; all gate
  assertions are source-verified and the economic outcomes are source-derived.
- `lat.md/` (excluding `tests/**` and `.cache/**`), `README.md` and `CHANGELOG.md` were
  surveyed and the `sorghum`/`WATER_STRESS_KY`/Ky/rotation references were read in full;
  the docs are used as implementation map, not as status proof.
- The distinction between the whole-field and zoned agronomy paths is the largest
  coverage caveat: the explicit Ky entry is live in `src/` but only for `field.cropStand`,
  not for zone stands created by the default opening.
