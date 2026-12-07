# Stage 8 - Failure modes and recovery (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Rejections are specific and non-destructive and no path mints cash or
nutrients, but facility condition has no repair path (LAG-08) and the
`manure_storage` waste duty is never enforced (LAG-06).

## Evidence matrix

| Failure | Rejection / effect (file:line) | Evidence |
| --- | --- | --- |
| Overflow | clamp loss + 18,000c lagoon fine once per episode - `manure-storage.ts:577-624` | source-verified |
| Missed collection | `COLLECTION_MISSED` notice, enabling `collect_waste` - `waste-system.ts:453-489` | source-verified |
| Expired dead-stock deadline | `deadStockDeadlineHours` `waste-system.ts:336-346`; Night check `:640-659`; notice enabling `manage_predation` `observe-alerts.ts:3366` | source-verified |
| Setback breach | efficacy cut + `manure_runoff` violation - `tools/registry/manure.ts:583-591` | source-verified |
| Winter ban | efficacy cut + violation - `tools/registry/manure.ts:489-506`; compost `manure-storage.ts:1049-1055` | source-verified |
| Insufficient spreader capacity | `INSUFFICIENT_INVENTORY` / `CAPACITY_EXCEEDED` - `tools/registry/manure.ts:251-273` | source-verified |
| Caller-forged nutrient value | recomputed from species profile; caller AU/water-class echoed as `ignoredArgs` - `tools/registry/manure.ts:321-394,533-549` | source-verified |
| Compost not ready | `NOT_READY` - `manure-storage.ts:988` | source-verified |
| Haul cap | `RECORD_CAP_EXCEEDED` - `manure-storage.ts:774-777` | source-verified |
| Facility wear | `structuresWearNight` - `finance/structure-wear-night.ts:11,38-56` | source-verified |

## Trace

- Overflow is bounded and idempotent; the fine posts to `fines` and reduces
  cash, never mints it.
- Rejections return the original state or an unchanged result, so a failed
  action does not partially mutate.
- Condition decays 0.5 points per 30 days and no repair tool touches
  `extendedSystems.manureStorage.facilities`, so NAV derating is
  unrecoverable in-run.

## Defects evidenced here

- LAG-06: `manure_storage` is a published duty (`waste-system.ts:86,100`) but is
  never in `missedDuties` (`:634-659`) and cannot be charged by `collect_waste`
  (`operations.ts:199-204`) or `contain_spill` (`:329-336`).
- LAG-08: facility condition wears but cannot be repaired; NAV only derates
  (`scoring-nav-helpers.ts:58-70`).
