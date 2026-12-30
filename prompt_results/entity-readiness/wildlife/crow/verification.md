# Verification

Static verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run (`bun test`, check chain and live providers deliberately not executed).

## Persona record

- Seed `crow-audit-365`, ruleset `realism_v1`, opening `standard`, horizon 365 days; `corn` whole-field, `sunflower` for the bird-exposure channel.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Consumers in `src/` (non-test) |
|---|---|---|---|---|
| `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` | yes | yes | yes | `wildlifePressure`, `wildlifeFlockPhase`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeFieldFactor`, `observe.ts` |
| `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` | yes | yes | yes | `wildlifeControlCatalogue`, `wildlifeDamageRemainingForSpecies`, `installWildlifeControl`, `registry/wildlife.ts` |
| `src/farmbench/engine/wildlife.ts#wildlifePressure` | yes | yes | yes | `wildlifeObservation`, `wildlifeFieldFactor`, `registry/wildlife.ts` |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | `agronomy.ts:1700`, `agronomy.ts:2198`, `observe-alerts.ts:4586`, `registry/wildlife.ts:219` |
| `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` | yes | yes | yes | `wildlifeTreatmentDecision`, `wildlifeFieldFactor`, `observe.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | yes | `registry/wildlife.ts:154` |
| `src/farmbench/engine/wildlife.ts#wildlifeObservation` | yes | yes | yes | `registry/wildlife.ts:57` |
| `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | yes | yes | yes | `observe-views.ts:7613` |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | yes | `wildlife.ts:11/419`, `pests.ts:1122` |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | yes | `agronomy.ts:1652`, `agronomy.ts:2190` (zones) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | scheduler, facade, dispatcher harness |

## Tool registration anchors

| Tool | Registry entry | Phase | Domain | Duplicate registration |
|---|---|---|---|---|
| `scout_wildlife` | `registry/wildlife.ts:31` | `M/A/E` | `field_work` | none (registry asserts name uniqueness) |
| `install_wildlife_control` | `registry/wildlife.ts:134` | `M/A/E` | `field_work` | none |
| `get_wildlife_status` | `registry/wildlife.ts:183` | `*`, `readOnly` | `field_work` | none |

## lat.md references

All nine prompt-named documents resolve: `tool-catalog.md` (line 21), `tool-domains.md` (line 53), `tools.md`, `tool-plumbing.md`, `precision-agronomy.md` (lines 74–87), `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`.

## Arithmetic re-derivation

- `wildlifeExposureDaysForSpecies('crow')` = `min(120, 260 − 40)` = 120.
- `maxYieldLossPct` in `economicThresholdForSpecies('crow')` = `min(0.18, 0.025 × 120 = 3.0)` = 0.18.
- Cheapest crow control = `bird_netting` (3,400 cents/acre, efficacy 0.7).
- `economicThresholdPressure` = 3,400 / (100,000 × 0.18 × 0.7) = 0.26984 → published 0.27.
- Maximum live season loss at pressure 1 on every crow-vulnerable day (corn, pest sensitivity 0.15): `1 − (1 − 0.025)^0.15` = 0.379% of crop value = 379 cents/acre. Soybean (0.22): 0.555% = 555 cents/acre. Both are 6–9× below the 3,400 cents/acre netting cost.

## Summary

- Anchors checked: 11; missing: 0.
- Factors checked via source: 8; unresolved: 0.
- Runtime-probed claims: 0.
- Committed-artifact citations used: 4 test files (listed below).

Committed-artifact (dated, not re-run): `tests/unit/engine/wildlife.test.ts`, `tests/unit/engine/wildlife-scout-noop.test.ts`, `tests/unit/engine/p1-wildlife-pressure.test.ts`, `tests/unit/engine/enh-wildlife-lot-damage.test.ts`.
