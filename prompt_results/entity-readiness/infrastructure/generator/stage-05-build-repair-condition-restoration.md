# Stage 5 — Build, repair and condition restoration

**Stage verdict:** Partial
**Findings:** F-01
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Repair / construct gain | `infrastructure-assets.ts#repairInfrastructureAsset / #applyInfrastructureConstruction` | source-verified |
| Construct order gap | `registry-work-orders.ts 300-339 / crop-operations.ts 1216-1217` | source-verified |

## Complete trace

- **Exposed:** repair tool
- **Reachable:** cash or completed construct order
- **Executed:** direct repair live; construct path unbound
- **Effective:** condition 100, failed:false
- **Observable:** specific rejection codes
- **Settled:** one ledger posting
- **Repeatable:** order id stamped once

## Fix / next step

Add asset-bound `construct_infrastructure` effect.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
