# Stage 5 - Infrastructure

Trace ditches, culverts, lanes and entrances through registration, inspection, Night failure and repair.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`. |
| Reachable | Pass | Normal operations-domain tools with field/asset ids. |
| Executed | Pass | Handlers mutate the infrastructure inventory and post costs. |
| Effective | Pass | Failed access/drainage assets block field work and derate drainage through `assetServiceFactor`. |
| Observable/recoverable | Pass | Status and notices name failed asset ids, kinds and repair tool. |
| Settled/durable | Pass | Asset state persists; repair restores service. |
| Repeatable/economical | Pass | Repeat inspect/repair cycles are bounded and priced. |

## Trace

- **Tool/schema:** infrastructure entries in `src/farmbench/tools/registry/infrastructure.ts`.
- **Registration/availability:** `infrastructureToolEntries`; `get_infrastructure_status` is read-only.
- **Handler:** registration creates a bounded asset; inspection records due/condition; repair clears failures and posts cost (`src/farmbench/engine/infrastructure-assets.ts`).
- **Engine mutation:** `advanceInfrastructureNight` rolls seeded failures and emits notices; `infrastructureBlocksField` blocks only failed access/drainage assets; `infrastructureFieldGate` names failed ids/kinds/repair tool (`lat.md/land-water.md:39`; `src/farmbench/engine/infrastructure-assets.ts`).
- **Scheduler/Night caller:** `runNightAutomations`/`advanceInfrastructureNight`.
- **Persisted state/invariants:** `InfrastructureAssetState`; validated by `assertInfrastructureState`.
- **Observation/alert:** Night failure notices carry kind-specific codes and asset ids; status shows condition/due.
- **Ledger/NAV:** capital and repair post to the ledger; registered infrastructure is a NAV sub-bucket (`src/farmbench/engine/scoring.ts:578-590`).
- **Source symbol:** `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`; `#infrastructureBlocksField`; `#advanceInfrastructureNight`; `#assertInfrastructureState`.
- **Evidence class:** source-verified.

## Stage result

Infrastructure is fully functional: assets are bounded, failures are seeded on Night, failed drainage/access assets derate or block the field, and repair is named and priced.
