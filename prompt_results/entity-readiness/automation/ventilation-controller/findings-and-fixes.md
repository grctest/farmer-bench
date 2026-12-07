# Findings and fixes - ventilation controller

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| VN-F01 | Medium | Ventilation adds a flat +0.5 health/night and ignores temperature, humidity and density |
| VN-F02 | Low | The controller is enabled by a `frost_heater` rule, a semantic mismatch |
| VN-F03 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |

## VN-F01 - Thermal outcome not changed (Medium)

- Where: `src/farmbench/engine/automation-effects.ts#autoVentilation`.
- Fix: feed persisted airflow/density/temperature into the effect and lower the thermal load (`heatFactorForHerd` input) instead of only adding health.
- Positive regression: heatwave with controller -> lower thermal load than without.
- Negative regression: no controller -> unchanged factor.

## VN-F02 - Rule label (Low)

- Where: `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.ventilation_controller.ruleKind`.
- Fix: neutral rule name or dedicated ventilation rule.
- Positive regression: enabling the rule runs ventilation.
- Negative regression: no asset -> advisory.

## VN-F03 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Fix: none.
