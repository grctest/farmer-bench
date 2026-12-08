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

## Enhancement pass

Re-verified against the current tree (read/grep only, no dispatcher):

- Catalog literals: `equipment.json:608-634` (T1, tractor, 75 hp, 2.4 m, 3 ac/h,
  `stone_pick`, 1500000/787500/33750, lead 0, null fuel).
- Stone ceiling gate: `registry-work-orders.ts:517-527` (`BELOW_STONE_CEILING`,
  `stoneCeilingByCrop` `soil-grading.ts:370-374`).
- Stone removal and trample: `crop-operations.ts:1922-1945`; zoned path
  `scheduler/zone-commit.ts:154-164`.
- Harvest consumers: `crop-quality.ts:851-871`, `:106`;
  `crop-completion-harvest.ts:268-282`, `:692-708`; `soil-grading.ts:336-344`,
  `:383-394`.
- Sale pricing: `tools/registry/machinery.ts:1445-1576`;
  `machinery.ts:488-500`, `:565-580`, `:1773-1778`, `:1822-1878`.
- Calibration mapping: `machinery-logistics.ts:67-106`; `calibration.ts:47-99`.
- Cold wear: `COLD_WEAR_MULTIPLIER` `machinery.ts:181`, consumed at
  `inputs.ts:1005` and `machinery-system.ts:450`.

Queries used: `stone_picker`, `stoneLoad|potatoBlightQuality`,
`stoneLoad|stone_pick|BELOW_STONE_CEILING`, `machineSaleQuoteCents|auctionSettlement`,
`calibrationKindsForMachine`, `COLD_WEAR_MULTIPLIER`.

Evidence-class summary: all re-checked claims source-verified; one finding
corrected (STONE-01 severity), one invalidated (STONE-06), one scope-corrected
(STONE-03). No runtime probe was performed.
