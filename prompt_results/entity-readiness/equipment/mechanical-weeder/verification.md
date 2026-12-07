# Verification — Mechanical weeder

## Method

Source-first audit of the current tree (`/workspace/farmer-bench`) with direct reads and grep. Traced the `weed` work order from `start_work_order` through activation gates, machinery Night, completion (seedbank/resistance/injury), observation and scoring/invariants. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `crop-operations.ts`, `calibration.ts`, `application-constraints.ts`, `pests.ts`, `scheduler/work-orders.ts`, `scheduler/index.ts`, `scoring.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`, `registry/scheduler.ts`
- `lat.md/` docs (machinery-labor, crops, crop-operations, land-water, scheduler)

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
| Weed-activation gates | Resolved: `HOE_NON_ROW_CROP`, `WEED_PRESSURE_BELOW_THRESHOLD`, `WEED_TOO_LARGE_FOR_MECHANICAL` exist at activation. |
| WEED-01 | **Open:** no persisted herbicide-resistance change from cultivation. |
| HOE-01 | **Open:** row-spacing/canopy refusal incomplete. |

## Not verified / not performed

- No runtime of buy/lease/work-order/yield/auction.
- Yield effect of seedbank reduction is not run.
- Economics not established; catalog prices are `estimate`/`low`.
