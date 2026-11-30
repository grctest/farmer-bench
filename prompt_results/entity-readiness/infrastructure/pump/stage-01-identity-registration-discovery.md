# Stage 1 — Identity, registration and discovery

**Stage verdict:** Functional (drift)
**Findings:** F-06, F-07
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `pump` in kind list | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | source-verified |
| Due day 110 / cost 100,000c | `infrastructure-service.ts#infrastructureDueDay / #infrastructureRegistrationCostCents` | source-verified |
| Bounds 1–365, 0–100, ≤100 | `infrastructure-assets.ts#assertInfrastructureState` | source-verified |
| Status discloses service | `tools/registry/infrastructure.ts get_infrastructure_status` | source-verified |

## Complete trace

- **Exposed:** one register/inspect/repair/status family; `waterServiceAvailable` added for pump/well
- **Reachable:** engine-derived due/cost; caller `dueDay`/`conditionPct`/`repairCostCents` ignored and echoed
- **Executed:** `addInfrastructureAsset` enforces unique id and unknown-kind rejection
- **Effective:** condition/due day persisted on `extendedSystems.infrastructure.assets`
- **Observable:** status tool reports condition, due day and water service
- **Settled:** registration posts one capital entry; NAV prices basis × condition/100
- **Repeatable:** duplicate id rejected; second year preserves identity

## Fix / next step

Publish read-only ignored keys; register at full condition or price opening NAV at paid basis.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `INFRASTRUCTURE_ASSET_KINDS`, `register_infrastructure_asset (conditionPct:100)`. No dispatcher probe, live provider, `bun test` or full suite was run.
