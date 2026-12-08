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

## Enhancement pass

- **Re-verified from current source:** WEED-01 (`crop-operations.ts:178-249` vs `application-constraints.ts:1805`), HOE-01 (`registry-work-order-activation.ts:863,911,926`; `application-constraints.ts:1053`), WEEDER-04 (`machinery-logistics.ts:67-106`), WEEDER-05 (`machinery.ts:181`; `machinery-system.ts:450`).
- **Invalidated:** WEEDER-06 - `sell_machine` already prices via `machineSaleQuoteCents` -> `realisticResaleValueCents` (`machinery.ts:1773-1778`; `registry/machinery.ts:1495-1497`), so the claimed "resale ignores hours" gap does not exist. Stage 11 corrected accordingly.
- **Could not be re-verified:** runtime buy/lease/work-order/yield/auction, 365-day economics and second-season persistence - runtime not re-probed.
- **Queries used:** grep `weedResistanceForOrder|resistanceFactorAfterSpray`, `HOE_NON_ROW_CROP|WEED_TOO_LARGE_FOR_MECHANICAL|WEED_PRESSURE_BELOW_THRESHOLD|weedPassTimingOutcome`, `calibrationKindsForMachine`, `resaleValueAtCondition(`; reads of `crop-operations.ts:160-249,1600-1659`, `machinery.ts:480-579,1030-1074,1765-1799`, `registry/machinery.ts:1440-1500`.
- **Evidence-class summary:** all enhancement dispositions are source-verified. No committed-artifact, runtime-probed or historical claims were added; runtime remains "not re-probed".
