# Stage 1 — Identity, registration and discovery

**Stage verdict:** Functional (drift)
**Findings:** F-06, F-07, F-G1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `generator` kind / due 100 / cost | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS / infrastructure-service.ts` | source-verified |
| Bounds | `infrastructure-assets.ts#assertInfrastructureState` | source-verified |
| Registration only adds asset | `tools/registry/infrastructure.ts 150-180` | source-verified |

## Complete trace

- **Exposed:** one register/inspect/repair/status family
- **Reachable:** engine-derived due/cost; forged keys ignored
- **Executed:** addInfrastructureAsset enforces unique id
- **Effective:** asset persisted; no power capacity/fuel/autoTransfer created
- **Observable:** status exposes condition/due/fuel from the power seam
- **Settled:** one capital posting; NAV basis × condition
- **Repeatable:** duplicate id rejected

## Fix / next step

On `kind === 'generator'`, call `installGenerator` with published kW/fuel or add a binding tool; disclose the requirement.
