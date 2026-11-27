# Stage 05 — Build, repair and condition restoration

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `repairInfrastructureAsset` condition 100/`failed:false` | `infrastructure-assets.ts:498-555` (state `510-520`) | Stamps + optional work-order/machine ids | S |
| `clearLinkedStorageFailure` | `infrastructure-assets.ts:470-495` | bin/silo only | S |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10`, `applyStructureConstruction` idempotent | `infrastructure-assets.ts:89,940-1061`; caller `crop-operations.ts:1211-1219` | Clamped gain, one order stamp, resale from stable basis | S |
| Asset construct path | `applyInfrastructureConstruction:565-651`; `infrastructure.ts:245-295` | Requires completed `construct` order; +10 condition; no second cash | S |
| Failed job no free condition | `infrastructure.ts:253-263` | `PRECONDITION_FAILED` + `start_work_order` | S |

## Complete trace

- **Handler**: cash path `NO_REPAIR_NEEDED`/`INSUFFICIENT_CASH` (`297-310`); construct path idempotent.
- **Engine mutation**: `repairs`/`cash` posting at recorded cost (`infrastructure-assets.ts:523-542`) on cash path only.
- **Night / scheduler**: `crop-operations.ts#applyFieldOperationCompletion`.
- **Observation / alert**: `INFRASTRUCTURE_CONSTRUCTED` notice.
- **Ledger / NAV**: single repair post; condition-scaled NAV restored.
- **Evidence class**: S; no runtime probe.
