# Gate 08 — Valued and refused correctly

Every asset and dependent-product outlet consumes the same condition and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Infra NAV | Condition-priced NAV | src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents |
| Automation resale | Sale path | src/farmbench/engine/automation-assets.ts#sellAutomationAsset |
| Sensor residual | Residual value | src/farmbench/engine/info-sensors.ts#sensorResidualCents |
| Duplicate guard | Duplicate-sensor guard | src/farmbench/engine/info-sensors.ts#duplicateActiveSensor |
| Market mult | Market sensor multiplier | src/farmbench/engine/info-sensors.ts#marketSensorMultiplier |
| Pump gate | Pump-gated refusal | src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate |
| Shed mode | Skip-all shed rule | src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE |
| Greenhouse debit | Fault debit 1,500c | src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS |
| Digester NAV | Digester NAV delta | src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents |
| MISSING — runoff refusal | Runoff-stamp outlet refusal untraced | MISSING — runoff refusal caller |

Verdict: Partially functional — resale, residual and pump/shed gates are live; runoff refusal is helper-only (F-14-11).

Evidence class: source-verified
