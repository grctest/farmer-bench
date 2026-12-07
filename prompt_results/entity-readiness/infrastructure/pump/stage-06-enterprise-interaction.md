# Stage 6 — Interaction with the enterprise it serves

A pump condition must change persisted service state for the enterprises it serves (irrigation and stock water), not just publish a notice.

## Verdict

**Partially functional.** Stock water genuinely consumes pump condition. Irrigation does not: the only pump reads on the irrigation path use the `failed` boolean, and the persisted general field derate is never read.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Stock water supply multiplies by `infrastructureKindFactor(state,'pump')` and is zero when the factor is zero | `src/farmbench/engine/water-operations.ts:269-284` | source-verified |
| `waterSystemStatus` is consumed by the herd tick and watering tools | `src/farmbench/engine/livestock-tick.ts:409`; `src/farmbench/tools/registry/animal-care.ts:402`; `src/farmbench/tools/livestock/registry-livestock.ts:2092`; `src/farmbench/tools/registry/foundation.ts:323` | source-verified |
| Irrigation order gate checks only `failed` kinds, not condition | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| `pumpDependentOrdersGate` checks only `failed === true` | `src/farmbench/engine/infrastructure-assets.ts:2596-2611` | source-verified |
| `fieldInfrastructureServiceFactor` writes `field.infrastructureServiceFactor` | `src/farmbench/engine/infrastructure-service.ts:227-288` | source-verified |
| Nothing reads `field.infrastructureServiceFactor` outside its writer | grep over `src/farmbench`: only `infrastructure-service.ts:274` | source-verified |
| `structureProvidesService` is only used for barn/shed service, `failedStorageSpoilageFactor` only for bin/silo/flower-cooler | `src/farmbench/engine/infrastructure-assets.ts:1150-1200`; consumers `housing.ts:386`, `storage.ts:1894`, `market-system.ts:527` | source-verified |

## Trace

- **Public tool/action:** `irrigate_field` (order gate), livestock `water` action, `get_infrastructure_status`.
- **Registration/availability predicate:** field/ herd existence.
- **Handler:** `assertIrrigationOrderGates`, `waterSystemStatus`.
- **Engine mutation:** stock-water supply litres; no irrigation mutation from pump condition.
- **Scheduler/Night caller:** `applyPumpDependentOrderExposure` (notice only).
- **Persisted state/invariants:** `field.infrastructureServiceFactor` (written, unread).
- **Observation/alert:** notices and status fields.
- **Ledger/NAV settlement:** indirect via livestock outcomes.
- **Exact symbols:** `infrastructureKindFactor`, `fieldInfrastructureServiceFactor`, `pumpDependentOrdersGate`.
- **Evidence class:** source-verified.

## Notes

The prompt's premise that "one pump" serves both irrigation and stock water is only half realised: stock water is condition-sensitive, irrigation is failed-flag-sensitive. A pump at condition 10 (storm/flood damaged, `failed` never set) delivers almost no stock water but passes every irrigation gate.
