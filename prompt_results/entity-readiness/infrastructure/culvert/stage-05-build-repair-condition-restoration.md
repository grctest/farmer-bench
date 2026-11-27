# Stage 05 — Build, repair and condition restoration

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `repairInfrastructureAsset` → condition 100, `failed:false` | `infrastructure-assets.ts:498-555` | Stamps at `510-520`; optional work-order/machine ids | S |
| `clearLinkedStorageFailure` for linked asset | `infrastructure-assets.ts:470-495` | bin/silo only; no second repair charge | S |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10`, `applyStructureConstruction` idempotent | `infrastructure-assets.ts:89,940-1061`; caller `crop-operations.ts:1211-1219` | Gain clamped, one work-order stamp, resale recomputed from stable basis | S |
| Asset construct path | `applyInfrastructureConstruction:565-651`; handler `infrastructure.ts:245-295` | Requires completed `construct` order; +10 condition; no second cash post | S |
| Failed job grants no free condition | `infrastructure.ts:253-263` | `PRECONDITION_FAILED` with `start_work_order` hint | S |

## Complete trace

- **Handler**: cash path checks `NO_REPAIR_NEEDED` / `INSUFFICIENT_CASH` (`297-310`); construct path calls `applyInfrastructureConstruction`.
- **Engine mutation**: `repairs`/`cash` posting at recorded cost (`infrastructure-assets.ts:523-542`) on cash path only.
- **Night / scheduler caller**: `crop-operations.ts#applyFieldOperationCompletion`.
- **Observation / alert**: `INFRASTRUCTURE_CONSTRUCTED` notice (`infrastructure-assets.ts:632-645`).
- **Ledger / NAV**: single repair posting; condition-scaled NAV restored.
- **Evidence class**: S; no runtime probe.
