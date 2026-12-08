# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What verified

- Tool registration and phase for `plant_field`, `get_replant_advice`, `get_crop_guide`, `get_field_microclimate`, `get_field_status`, `get_weather_forecast`, `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status` (grep over `src/farmbench/tools/registry`).
- Calibrated timing helpers exist and have production callers (`timing-curves.ts` → `crop-completion.ts`, `crop-zones.ts`, `agronomy.ts`).
- Frost gate call chain `water-rights.ts#frostPlantingGate` ← `registry-work-order-planting.ts:137`.
- Night insurance callers `insuranceSettlementNight` (`finance-system.ts:176`) and `settleDuePreventedPlanting` (`lending-night.ts:126`).
- Seed consumption is bound-state gated (`registry-work-order-planting.ts:106-110`, `:1569-1583`).
- `get_replant_advice` reads persisted stand fields and ignores caller overrides.

## What did NOT verify

- Whether a 365-day seed-42 run reaches terminal state, and whether the persona is profitable (no dispatcher probe authorized).
- Whether every insurance rejection code is non-destructive at runtime (source only).
- The generated fallback schema contents in the minified JSON (not inspectable without shell tooling).

## Queries used

```
grep "plant_field|get_replant_advice|..." src/farmbench/tools/registry
grep "calibratedPlantingYieldFactor|...|FINAL_PLANTING_VOID_FACTOR" src/farmbench
grep "settleDuePreventedPlanting|coverageVoidForFilings|filedAcreageFor|insuranceSettlementNight|frostPlantingGate|FROST_TENDER_CROPS" src/farmbench
grep "finalPlantingOverride" src/farmbench
```

## Evidence summary

| Class | Count |
|---|---|
| source-verified | stage traces 1-6; findings P28-01..03 |
| committed-artifact | none used |
| runtime-probed | 0 |
| historical | prior lead V28-02 (re-derived as resolved) |

## Enhancement pass

Re-verified (source-verified):

- P28-01 duplicate list: `weather.ts:50-56` (5 ids) vs `water-rights.ts:1202-1204` (14 ids derived from `FROST_CROP_HARDINESS_C`); `frostHarvestGate` uses the local list and a fixed 2 °C at `weather.ts:1420,1433`. Corrected: `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:343-373`) never calls the gate, `frostHarvestGateForField` (`water-operations.ts:718`) has no caller, and `assertFrostHarvestGateParity` compares the gate to itself (`weather.ts:1471-1496`).
- P28-02: readers at `crop-completion.ts:841` and `invariants-foundation.ts:835`; rejections at `registry-work-order-planting.ts:1238-1249`, `:1729-1735`; no writer found.
- P28-03: `lat.md/*.md` listing lacks the four named docs; the brief still names them.
- V28-02: `observability.ts:2700-2716` reads persisted stand fields; `:2753-2755` echoes `ignoredArgs`.

Could not be re-verified: whether a 365-day seed-42 run is profitable or reaches terminal state; dispatcher-level frost rejection codes. No probe was authorized.

Queries used: `FROST_TENDER_CROPS`, `frostHarvestGate`, `frostHarvestGateForField`, `finalPlantingOverride`, `calibratedPlantingSoilTempGate`, `calibratedPlantingYieldFactor|calibratedPlantingCropForCrop|timingSlopeForCrop`, `lat.md/*.md` glob.

Stale references: none in the report's own citations; the only stale item is the prompt's "still open V28-02" note, which current source contradicts.

Evidence-class summary: source-verified 2 confirmed + 1 corrected; committed-artifact 0; runtime-probed 0; historical 1 lead (V28-02).
