# Findings and fixes — barley

Severity per the shared consequence contract: Critical blocks the core chain; High breaks a paid
consequence; Medium weakens it; Low is documentation/edge drift. Evidence classes: source-verified
(SV), committed-artifact (CA), historical (H).

## Resolved since prior audit

Prior run: `prompt_results/consequences/crops/barley/`.

- **B1 (protein-band documentation)** — *resolved*. `MALTING_PROTEIN_BAND_PCT = {min: 9, max:
  12.5}` (`src/farmbench/engine/crop-quality.ts:1866`) is the single published band; the
  `crop-nutrients.ts:130` comment agrees. The 11.5–13.5% band in the prompt/plan text is stale
  historical prose, not source truth.
- **B2 (coarse germination-decay step)** — *still open*, extended by BG-3. The step
  (`crop-quality.ts:2149-2157`: 12/5/1 pp per 30 days) is unchanged; the settlement re-derivation
  exists but is unreachable without `holdingDays`.

## Findings (severity-ranked)

### BG-1 (High) — Pre-plant N is never recorded for the barley protein program

- Location: `src/farmbench/engine/crop-operations.ts:625-666` (`applyFertilizerWorkOrder`,
  `proteinInputs` gated on `field.cropStand?.cropId === 'barley'`), read at
  `src/farmbench/engine/crop-completion-harvest.ts:760-789`.
- Evidence: **SV**.
- Caller chain: `fertilize` work order → `applyFertilizerWorkOrder`; a pre-plant application has
  no barley stand, so `proteinInputs` stays undefined → harvest takes the `else` branch
  (`maltingFactor = 0.7`, `maltingGrade = 'feed'`).
- Before/after: soil N rises and cash falls; `field.proteinInputs` remains absent; the lot settles
  `feed`.
- Ledger/NAV: fertiliser debit posts normally; the malting premium and up to 0.8–1.08 value factor
  are unattainable.
- Fix: record the N program on the field regardless of stand presence (keep an accumulator in
  `applyFertilizerWorkOrder` keyed only on `isNitrogen`, seeding `soilNSupplyLbAc` from soil), or
  seed `proteinInputs` at planting from completed pre-plant fertiliser orders; keep the split-pass
  timing weights in `barleyProteinPctFromNitrogen`.
- Positive regression: pre-plant 80 lb N then plant; `get_field_status` projects ~10.4% and
  harvest yields grade `malting` with `proteinInputs.passes.length === 1`.
- Negative regression: pre-plant 300 lb N; harvest grade is `feed` and `donRiskPct`/protein
  rejection is reported, never `malting`.

### BG-2 (Medium) — Mulch-bonus advisory and settlement disagree on the gating crop

- Location: `src/farmbench/engine/timing-curves.ts:1201-1205`
  (`mulchCarryStateForField` checks `MULCH_BONUS_CROPS.has(lastHarvestCropId)`) versus
  `src/farmbench/engine/crop-completion.ts:975-978` (`mulchBeforeTill` checks
  `MULCH_BONUS_CROPS.has(crop.id)`, the crop being planted). Alert caller:
  `observe-alerts.ts:1126-1148`.
- Evidence: **SV**.
- Effect: prior barley → plant canola: the alert says "bonus eligible" but settlement pays no
  +2.5%; prior canola → plant barley: the alert says "not earned" but settlement pays it.
- Before/after: `establishmentBonusPct` differs by up to 2.5% of yield; no ledger entry changes.
- Fix: make both read the same identity. Prefer the residue source (`lastHarvestCropId`) in
  `crop-completion.ts`, or change the advisory to read the planted crop; add one shared predicate.
- Positive regression: prior barley residue, mulch before till, plant canola → settlement bonus 0
  and the alert says not eligible.
- Negative regression: prior canola residue, mulch before till, plant barley → alert and
  settlement agree (both eligible or both not, by the chosen authority).

### BG-3 (Medium) — Stored germination decay is not enforced for malting/feed barley lots

- Location: `src/farmbench/engine/crop-quality.ts:1483-1504` (early return for
  `grade === 'malting' || 'feed'` skips `decayedGerminationPct` at `:1518-1528`); settlement
  re-derivation at `:2326-2336` needs `holdingDays`, but
  `src/farmbench/engine/market-sale-paths.ts:182-229` (`lotQualityPricingInputs`) never supplies
  it and no other caller does (only the type field at `market-sale-paths.ts:443` and pass-through
  at `:544`).
- Evidence: **SV**.
- Effect: a heat-damaged or wet-held malting lot keeps germination 95 (and the malting premium)
  until grade aging drops malting→feed at 120 real days; the documented 12/5/1 decay reaches only
  the advisory `cropQualitySaleOverlay`.
- Fix: in `lotQualityPricingInputs` add `holdingDays` derived from
  `storageQuality.storedYearIndex/storedDay` and the clock; and decay `germinationPct` in the
  malting/feed branch (or stamp a persisted `germinationDecayedPct`).
- Positive regression: malting lot, overheated, 60 days held → settlement germination < 95 and
  the malting claim is refused; a dry cool lot at 60 days keeps ≥95.
- Negative regression: re-drying does not restore germination; a second sale cannot pay malting
  once the decayed value is persisted.

### BG-4 (Medium) — Preceding cereal adds no Fusarium inoculum to barley

- Location: `src/farmbench/engine/crop-zones.ts:1951-1958` (`inoculum` counts
  `record.cropId === stand.cropId` only) versus the host-group map
  `src/farmbench/engine/crop-quality.ts:1612-1623` (`barley`, `winter_wheat`, `oats`, `rye`,
  `sorghum` share `sorghum_small_grain`).
- Evidence: **SV**.
- Effect: wheat→barley contributes no extra head-blight inoculum; only barley→barley does. The
  prompt's "preceding cereal carries Fusarium pressure" is not implemented in the stand's
  infection pressure.
- Fix: compute inoculum with the same host-group predicate as `rotationPathogenPressure`
  (export a shared `pathogenHostGroupFor(cropId)` and count recent host records).
- Positive regression: winter wheat predecessor, high leaf wetness → `infectionPressure` > the
  no-history control; fungicide at head still protects.
- Negative regression: non-host predecessor (e.g. soybean) → pressure unchanged from the
  no-history control.

### BG-5 (Medium) — Planting timing has two authorities: calibrated (whole field) vs legacy (zones)

- Location: `src/farmbench/engine/crop-completion.ts:824-829` uses
  `calibratedPlantingYieldFactor` (`spring_grain`, Apr 1–25, `timing-curves.ts:369-374`) while
  `src/farmbench/engine/crop-zones.ts:496-499` (`plantZone`) uses
  `plantingDateYieldFactor` with `PLANTING_SLOPES.barley` (optimum Apr 15,
  `timing-curves.ts:93-98`).
- Evidence: **SV**.
- Effect: the same crop planted the same day prices differently depending on whether the field is zoned; with zones enabled by default (`run-config.ts#SPATIAL_DEFAULTS`) the zoned path is the common one.
- Before/after: `plantingFitness` and hence `yieldPotentialPerAcre` differ (e.g. Apr 5: calibrated
  1.0 vs legacy 0.98).
- Fix: use `calibratedPlantingCropForCrop` + `calibratedPlantingYieldFactor` in `plantZone`
  exactly as the whole-field path does.
- Positive regression: Apr 5 planting through both paths yields identical fitness.
- Negative regression: May 10 planting through both paths yields identical (penalized) fitness
  and neither is silently better.

### BG-6 (Low) — Three different barley planting windows are published

- Location: catalog optimal Mar 25–Apr 10 (`catalog/data/crops/barley.json`); legacy slope
  optimum Apr 15 (`timing-curves.ts:93-98`); calibrated `spring_grain` Apr 1–25
  (`timing-curves.ts:369-374`).
- Evidence: **CA**, **SV**.
- Fix: document the calibrated window as authoritative in the catalog provenance and derive the
  legacy optimum from the catalog midpoint (as done for canola and winter wheat) or delete it
  once BG-5 is fixed.
- Positive regression: a guide readout quotes one window.
- Negative regression: a test asserts the legacy optimum equals the catalog midpoint.

## Summary

| ID | Severity | Status |
|---|---|---|
| BG-1 | High | Open |
| BG-2 | Medium | Open |
| BG-3 | Medium | Open |
| BG-4 | Medium | Open |
| BG-5 | Medium | Open |
| BG-6 | Low | Open |
| B1 | Low | Resolved |
| B2 | Low | Still open (folded into BG-3) |
