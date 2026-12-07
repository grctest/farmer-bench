# Stage 1 — Identity, registration and discovery

`generator` must be a bounded, uniquely identified infrastructure kind with a 100-day clock, and registration must bring the power seam into existence with real capacity/fuel.

## Verdict

**Fully functional for identity/registration mechanics; the pricing basis is inconsistent with the automation route.** The kind exists, the due day is derived (not caller-forged), state is bounded, and `register_infrastructure_asset` calls `installGenerator`.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `generator` is in `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161-175` | source-verified |
| `infrastructureDueDay('generator')` returns 100 | `src/farmbench/engine/infrastructure-service.ts:47-76` (71-72) | source-verified |
| Public register tool forces the canonical due day and echoes caller overrides | `src/farmbench/tools/registry/infrastructure.ts:170-191` | source-verified |
| `addInfrastructureAsset` dedupes ids and stamps registration year | `src/farmbench/engine/infrastructure-assets.ts:708-748` | source-verified |
| `assertInfrastructureState` bounds count/condition/due day | `src/farmbench/engine/infrastructure-assets.ts:2949-3016` | source-verified |
| Registering a generator calls `installGenerator(registered, 20 kW, 100 L)` | `src/farmbench/tools/registry/infrastructure.ts:178-185`; `power-system.ts:98-99` | source-verified |
| `installGenerator` adds kW/fuel and sets `autoTransfer:true` | `src/farmbench/engine/power-system.ts:456-500` | source-verified |
| Registration cost is the flat 100,000c provisional basis | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| The `generator_auto_transfer` automation asset costs 2,800,000c and installs 20 kW/200 L | `src/farmbench/engine/automation-profiles.ts:148-152`; `automation-assets.ts:227-238` | source-verified |
| `get_infrastructure_status` exposes condition and due day, but **not** generator fuel | `src/farmbench/tools/registry/infrastructure.ts:373-398` | source-verified |
| Fuel/capacity are exposed through `get_power_status` | `src/farmbench/tools/registry/operations.ts:866` (power status view) | source-verified |
| The opening scenario registers no generator | `src/farmbench/engine/scenario.ts:195-201` | source-verified |

## Trace

- **Public tool/schema:** `register_infrastructure_asset` (`kind`, `assetId`/`asset_id`, `fieldId`), phase `M/A/E`.
- **Registration/availability predicate:** cash ≥ cost; no other prerequisite.
- **Handler:** posts `structures`/`cash`, calls `addInfrastructureAsset`, then `installGenerator` for generator kind.
- **Engine mutation:** asset array + `extendedSystems.power` capacity/fuel.
- **Scheduler/Night caller:** `advanceInfrastructureNight` and `advancePowerNight`.
- **Persisted state/invariants:** asset record and `PowerState`.
- **Observation/alert:** `get_infrastructure_status`, `get_power_status`.
- **Ledger/NAV settlement:** cash −100,000c; NAV via the asset bucket.
- **Exact symbols:** `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureDueDay`, `installGenerator`, `GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`.
- **Evidence class:** source-verified.

## Notes

- The prompt's expectation that `get_infrastructure_status` exposes fuel is not met; fuel is a power-seam field (finding G-06).
- Registering the infrastructure generator is 28× cheaper than the automation generator for the same kW (finding G-01).
