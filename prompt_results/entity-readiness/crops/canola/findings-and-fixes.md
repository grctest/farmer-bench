# Findings and fixes — canola (source-verified re-run)

Severity ranking follows the prompt: Critical (core-loop blocker / state
corruption / harness crash / money mint), High (advertised capability dead,
materially misleading, economically exploitable, major compliance gap), Medium
(partial mechanic, hidden state, material agent friction), Low (localized
schema/document/helper drift).

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 5 |

No Critical/High/Medium defect was found in the current canola loop. The
legume-credit exclusion (the prompt's designated High-risk negative claim), the
0.65 stand fraction, the `fs25_boosted` pollination path, caller-price filtering,
single-shot settlement and the storage spoilage chain are all live in current
source. The remaining items are localized disclosures, a rotation host-group
gap, and missing fixed-seed economic evidence (not code defects).

## Open findings

### CN-01 — Low — canola catalog rows are uniformly low-confidence estimates

- **Evidence class:** source-verified.
- **Detail:** `src/farmbench/catalog/data/crops/canola.json#provenance` marks
  `calendar` `fs25_reference/low`, `gdd`, `seeding`, `economics`, `nitrogen`
  `estimate/low`, and `yield` `usda_nass/low`. The numbers are live; the
  confidence label is not surfaced as an `evidenceStatus` on the crop guide.
  An agent can read 1,050¢/bu and 60 bu/ac as calibrated.
- **Exact fix:** in `src/farmbench/tools/registry/observability.ts#getCropGuide`,
  add a `provenance`/`evidenceStatus` block per published field sourced from
  `crop.provenance` (already validated by `catalog/schemas.ts#ProvenanceSchema`),
  labelled `estimate`/`low` where applicable; mirror it in
  `src/farmbench/engine/observe-views.ts` crop guidance. No engine math changes.
- **Positive regression:** `get_crop_guide` for `canola` returns a confidence
  block with `confidence: 'low'` on GDD/seeding/economics/nitrogen.
- **Negative regression:** a crop with a `medium`/`high` provenance row reports
  its own confidence, never a hard-coded `low`.

### CN-02 — Low — no Sclerotinia host-group row for canola

- **Evidence class:** source-verified (and **historical**: prior CN-02).
- **Detail:** `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
  maps `sunflower`, `dry_bean`, `sunflower_flowers`, `cut_flowers` to
  `'sclerotinia'` but has no `canola` entry. `rotationPathogenPressure` treats a
  host-group-less crop as same-crop-only, so a canola→sunflower or
  sunflower→canola succession does not price shared Sclerotinia inoculum even
  though canola is a Sclerotinia host. Same-crop canola pressure *is* priced
  (`ROTATION_INTERVAL_YEARS.canola = 2`); only cross-host pressure is absent.
  This is the explicit "remaining caveat" in the prompt's implementation notes.
- **Exact fix:** if canola is to be a host, add `canola: 'sclerotinia'` to
  `ROTATION_PATHOGEN_HOST_GROUPS` in `src/farmbench/engine/crop-quality.ts`
  (one line; `rotationPathogenPressure` and `refinedRotationQualityFactor` then
  consume it automatically via their existing host-group path). If the project
  decides canola is not a host for this benchmark, add a documented exclusion
  comment beside the table and a `lat.md/crops.md` note so the omission is
  deliberate rather than drift.
- **Positive regression:** a field history ending in sunflower followed by
  canola yields `rotationPathogenPressure(...) > 0`, and
  `refinedRotationQualityFactor` is below the no-pressure value.
- **Negative regression:** a canola follower after a non-host (corn) stays at
  the same-crop-only pressure (0), so a neutral rotation is not penalised.

### CN-03 — Low — humidity is not a live pollination input

- **Evidence class:** source-verified.
- **Detail:** the audit prompt asks that flowering-period rain, wind and
  humidity reach a real pollination gate. Rain, wind and temperature do:
  `src/farmbench/engine/bees.ts#forageWeatherFactor` uses `precipMm`, `tMinC`,
  `tMaxC`, `windMs`, and `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  forwards those four. Relative humidity never enters pollination; it is used
  only for storage aeration (`src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity`,
  `#aerationEquilibriumMoisturePct`). This is a scope/observability gap, not a
  dead core loop — no design doc claims humidity drives pollination.
- **Exact fix:** if humidity is intended as a pollinator-activity driver, add an
  optional `relativeHumidityPct` to `canonicalPollinationFactor`'s input (default
  `NEUTRAL_RELATIVE_HUMIDITY_PCT` from `weather.ts`), thread it into
  `forageWeatherFactor`, and have both the flowering tick (`src/farmbench/engine/agronomy.ts`
  around `canonicalPollinationFactor`) and harvest completion
  (`src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor`)
  pass `localWeather.relativeHumidityPct`. Otherwise document in
  `lat.md/weather.md` that pollination weather is temperature/rain/wind only.
- **Positive regression:** two otherwise identical flowering days differing
  only in RH produce different `pollinationFactor` and different canola
  biological yield.
- **Negative regression:** neutral RH leaves the current factor unchanged, so
  existing seeds' pollination numbers do not drift.

### CN-04 — Low — no paired hive / no-hive economic lane for canola

- **Evidence class:** source-verified (model path), **historical** (prior CN-03).
- **Detail:** the model path is live (`pollinationFactor` → `phenology.ts`
  biological yield and `crop-completion-harvest.ts` settlement value factor),
  but no fixed-seed paired lens lane isolates whether the hired hive's yield
  gain exceeds its fee. The benchmark cannot currently report that a rational
  canola agent should buy pollination.
- **Exact fix:** add a `canola-pollination` lane to the fixed-seed lens harness
  (`scripts/` lens driver) comparing careful-with-hive vs no-hive NAV/cash on
  the same seed, and record the paired delta in the reference baseline. No
  engine change.
- **Positive regression:** on the chosen seed the hive lane's realised NAV
  exceeds the no-hive lane by more than the pollination booking fee.
- **Negative regression:** a hive booked on a non-pollination-dependent crop
  (e.g. corn) produces no yield lift and only the fee.

### CN-05 — Low — no fixed-seed 365-day canola economics lane

- **Evidence class:** not probed (runtime not re-probed by operator constraint);
  **historical** (prior CN-04).
- **Detail:** the full canola season is composable from source, but there is no
  dedicated fixed-seed canola run reconciling 5.5 lb/ac seed, 80 lb/ac N with no
  legume credit, P/K, lime, crop protection, 7 L/ha planting, hired hive, fuel,
  drying, freight, insurance and custom work against a graded 1,050¢/bu sale.
  Economic viability is therefore **not established**; stage 13 is not
  verifiable here.
- **Exact fix:** add a canola lane to the sanctioned fixed-seed scripted driver
  and `docs/reference` baseline; execute with explicit operator authorization
  (this audit did not run tests or a dispatcher). Report technical support and
  economic viability separately.
- **Positive regression:** the careful canola lane reaches terminal state with
  clean outcomes and positive net on the published seed.
- **Negative regression:** a neglect lane (early cold plant, no hive, damp bin)
  ends with a lower grade / lower NAV and no phantom inventory.

## Resolved since prior audit (verified in current source; do not re-report as open)

The prior folder's README/findings are dated leads. The following are confirmed
fixed in the current source and are **not** carried as open findings:

- **0.65 final-stand fraction applied to yield** — `crop-completion.ts#applyPlantCompletion`
  now multiplies `typical_final_stand_fraction` into `yieldPopulationFactor`
  (lines 1025–1026), with canola's target emerged population published for
  replant (lines 1047–1050). (Prior "stand haircut" gap resolved.)
- **Legume-credit exclusion is explicit** — both the quality credit
  (`crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` contains
  `canola`) and the N credit (`crop-zones.ts#LEGUME_N_CREDIT_LB_AC` has no canola
  key; `crop-completion-harvest.ts` gates the harvest credit to soybean) are
  keyed on crop identity, not a broad oilseed flag.
- **Water-stress diagnostics live** — `agronomy.ts#waterStressKyDiagnostics`
  is consumed by `observe-alerts.ts`, `observe-views.ts` and
  `tools/registry/observability.ts`; the legacy `waterStressFactor` stays
  advisory with a named live path (`WATER_STRESS_KY`/`etDeficitYieldFactor`).
- **Caller-controlled sale pricing fixed** — `market-sale-paths.ts#settledLotPriceCents`
  is the single authority for spot/direct/elevator/specialty/contract outlets;
  price aliases are filtered by `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`.
- **Proposed work orders bind before seed consumption** —
  `registry-work-orders.ts#maybeActivateCropWorkOrder` and
  `registry-work-order-activation.ts#activateOperationWorkOrder`; scheduler
  consumes seed once at bind (`scheduler/index.ts#runScheduler`).
- **`MULCH_BONUS_CROPS` consumed at harvest** — in `timing-curves.ts`, read by
  `crop-completion.ts#establishmentBonusPct`.
- **Grain handling resolves the correct crop profile** — canola maps to its own
  `oilseed` profile in `catalog/data/grain-handling.json` (10–15% harvest, 8–10%
  safe storage, 13% severe gate, 50 lb/bu).
- **`fs25_boosted` not a notice-only boost** — `bees.ts#CROP_POLLINATION.canola`
  feeds `pollinationFactor`, which multiplies biological yield in
  `phenology.ts` and settlement value in `crop-completion-harvest.ts`.
