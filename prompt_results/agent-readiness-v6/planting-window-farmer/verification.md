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
