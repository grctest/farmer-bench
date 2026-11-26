# Stage 06 — Interaction with the enterprise it serves — pump

Gate classification: **Partially functional**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: `structureProvidesService` live callers are barn and shed only | `src/farmbench/tools/registry/housing.ts:185; tools/registry/machinery-logistics.ts:1109` |
| source-verified: `failedStorageSpoilageFactor` live callers are storage and market only | `src/farmbench/tools/registry/storage.ts:1446; engine/market-system.ts:380` |
| source-verified: `failedInfrastructureCount` live kinds are barn/grain_bin/silo | `src/farmbench/tools/registry/housing.ts:325-326; infrastructure-assets.ts:625-628` |
| source-verified: entity-specific service consumer status | `grep of src/farmbench/engine and src/farmbench/tools` |
| committed-artifact: design intent claims per-kind service | `lat.md/land-water.md#Farm utilities` |

## Full implementation trace

Public tool/action: none dedicated; the service claim is tested through dependent engine reads.
Registration/availability: the generic field gate is live (stage 04); it does not encode a per-kind service.
Executed/effective: PARTIAL live consumer: `field-work.ts#irrigate_field` reads `failedInfrastructureKinds(state, field.id)` and rejects with `IRRIGATION_ASSET_FAILED` when `well` or `pump` is failed (field-work.ts:172-179). This blocks creation of a new irrigation work order and names the failed assets. There is NO live read of pump condition for stock water (`livestock-tick.ts#...` reports stock-water loss from `water_system`, not from the pump asset), and no water-service field on `get_infrastructure_status`.
Dependent reads and settlement consume persisted truth where a consumer exists; for this asset there is no persisted service value that changes with condition, so the advertised interaction is a notice-only/generic-gate effect at best (finding F-04).
Evidence class: source-verified for absence of consumers (grep across src); no runtime probe.

## Entity-specific conclusion (pump, due day 110)

PARTIAL live consumer: `field-work.ts#irrigate_field` reads `failedInfrastructureKinds(state, field.id)` and rejects with `IRRIGATION_ASSET_FAILED` when `well` or `pump` is failed (field-work.ts:172-179). This blocks creation of a new irrigation work order and names the failed assets. There is NO live read of pump condition for stock water (`livestock-tick.ts#...` reports stock-water loss from `water_system`, not from the pump asset), and no water-service field on `get_infrastructure_status`.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
