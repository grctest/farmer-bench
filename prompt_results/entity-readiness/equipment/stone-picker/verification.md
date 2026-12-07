# Verification — Stone picker

## Method

Source-first audit of the current tree (`/workspace/farmer-bench`) with direct reads and grep. Traced the `stone_pick` tool → work order → activation/binding → machinery Night → completion → field stone state → harvest quality → scoring/invariants. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `crop-operations.ts`, `crop-quality.ts`, `soil-grading.ts`, `scheduler/work-orders.ts`, `scheduler/index.ts`, `scoring.ts`, `calibration.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`, `registry/scheduler.ts`
- `lat.md/` docs (machinery-labor, land-water, crops, crop-operations, scheduler)

## Evidence classes used

- **source-verified** for all cited claims.
- **runtime-probed:** none.
- **committed-artifact / historical:** prior prompt notes only as leads.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 buy schema | Resolved. |
| COMMON-08 lay-up | Resolved. |
| Post-invoke invariants | Resolved. |
| F-EQ-02 odometer | Resolved. |
| COMMON-03 alias / BELOW_STONE_CEILING | Resolved: `BELOW_STONE_CEILING` gate exists (`registry-work-orders.ts:523`). |
| STONE-01 | **Open:** stone affects dockage/bruise overlay, not `potatoBlightQuality`. |
| STONE-02 | **Re-scoped:** the gate is not skipped; undefined is coerced to 0 and refused. |

## Not verified / not performed

- No runtime of buy/lease/work-order/harvest/auction.
- Potato grade outcome from stone reduction is not run.
- Economics not established; catalog prices are `estimate`/`low`.
