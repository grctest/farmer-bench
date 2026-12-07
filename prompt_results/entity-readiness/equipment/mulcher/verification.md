# Verification — Mulcher

## Method

Source-first audit of the current tree (`/workspace/farmer-bench`) using direct reads and grep. I traced tool → schema → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants for `mulch` and `terminate_cover`. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-operations.ts`, `crop-completion.ts`, `intercropping.ts`, `scheduler/work-orders.ts`, `scheduler/index.ts`, `scoring.ts`, `tick.ts`, `ledger.ts`, `state/invariants.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry/scheduler.ts`, `registry-work-orders.ts`, `registry/field-work.ts`, `registry-work-order-activation.ts`
- `lat.md/` design docs (machinery-labor, crops, crop-operations, land-water, weather, scheduler, tool-plumbing)

## Evidence classes used

- **source-verified** for all cited claims.
- **runtime-probed:** none.
- **committed-artifact / historical:** prior prompt notes used as leads only.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 buy schema `recommendationId` | Resolved (`input-schema-fallbacks.ts`). |
| COMMON-08 lay-up no-op | Resolved (`lay_up_machine` explicit codes + 8,500¢ line). |
| Post-invoke invariants | Resolved (`runner/dispatcher.ts`). |
| F-EQ-02 odometer | Resolved (`machinery-system.ts:674`). |
| MULCHER-CALIBRATION-KIND | Kind registered (`calibration.ts:54`) but consequence still dead — **MULCHER-M-01 remains open**. |
| TERMINATE-COVER-LOOP | Resolved (`terminateIntercrop` banks N/residue). |
| MULCH-BONUS | Resolved (`crop-completion.ts:969`). |

## Not verified / not performed

- No runtime of buy/lease/work-order/termination/auction/lay-up.
- Economics not established; catalog prices are `estimate`/`low`.
- Second-season persistence is structural, not run.
