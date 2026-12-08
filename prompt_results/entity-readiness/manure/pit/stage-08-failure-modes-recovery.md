# Stage 8 - Failure modes and recovery (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Rejections are specific and non-destructive and no path mints cash or
nutrients, but facility condition has no repair path (PIT-08) and the
`manure_storage` waste duty is never enforced (PIT-06).

## Evidence matrix

| Failure | Rejection / effect (file:line) | Evidence |
| --- | --- | --- |
| Overflow | clamp loss + kind fine once per episode - `manure-storage.ts:577-624` | source-verified |
| Missed collection | `COLLECTION_MISSED` notice, enabling `collect_waste` - `waste-system.ts:453-489` | source-verified |
| Expired dead-stock deadline | `deadStockDeadlineHours` - `waste-system.ts:336-346`; Night overdue check `:640-659`; notice `DEAD_STOCK_OVERDUE` -> `manage_predation` `observe-alerts.ts:3366` | source-verified |
| Setback breach | efficacy cut + `manure_runoff` violation - `tools/registry/manure.ts:583-591` | source-verified |
| Winter ban | efficacy cut + violation - `tools/registry/manure.ts:489-506`; compost `manure-storage.ts:1049-1055` | source-verified |
| Insufficient spreader capacity | `INSUFFICIENT_INVENTORY` / `CAPACITY_EXCEEDED` - `tools/registry/manure.ts:251-273` | source-verified |
| Caller-forged nutrient value | nutrients are recomputed from the herd species profile; caller AU/water-class flags are echoed as `ignoredArgs` - `tools/registry/manure.ts:321-394,533-549` | source-verified |
| Compost not ready | `NOT_READY` - `manure-storage.ts:988` | source-verified |
| Haul cap | `RECORD_CAP_EXCEEDED` - `manure-storage.ts:774-777` | source-verified |
| Facility wear | `structuresWearNight` - `finance/structure-wear-night.ts:12,33-52` | source-verified |

## Trace

- Overflow is bounded and idempotent; the fine is posted to `fines` and cash is
  reduced, never minted.
- Rejections return the original state (`{ok:false, state}`) or an unchanged
  `ToolInvocationResult`, so a failed action does not partially mutate.
- Condition decays 0.5 points per 30 days but no tool (`repair_structure`
  included, `tools/registry/machinery-repair.ts:437-579`) touches
  `extendedSystems.manureStorage.facilities`, so the NAV derating is
  unrecoverable in-run.

## Defects evidenced here

- PIT-06: `manure_storage` is a published `WasteDutyKind`
  (`waste-system.ts:86,100`) but is never added to `missedDuties`
  (`:634-659`) and cannot be charged by `collect_waste` (fixed
  `container_return`, `operations.ts:199-204`) or `contain_spill`
  (restricted duty list, `:329-336`).
- PIT-08: manure facility condition wears but cannot be repaired; NAV
  (`scoring-nav-helpers.ts:58-70`) only derates.
