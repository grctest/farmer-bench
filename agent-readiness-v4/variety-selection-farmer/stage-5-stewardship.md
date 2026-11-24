# Stage 5 — Stewardship (v4)

**Fixed (V-09).** Planting an unlicensed saved lot returns `LICENSE_REQUIRED` with `enablingTool: 'relicense_seed'` (`tools/registry-work-order-planting.ts:562-567`), so the fine now names its recovery path. Cleanout hours and stewardship audit helpers remain in `engine/specialty-contracts.ts`.

**Still broken (V-06).** Refuge share is checked by `refugeComplianceMet` (`engine/specialty-contracts.ts:247-261`) and the order-side notice (`engine/input-market.ts:786-816`), but no planting gate consumes it. **Fix:** persist refuge acres/total on the order and plant `effectData`; gate `activate_work_order`/`plant_field` with `REFUGE_SHORTFALL`. Source-verified, runtime not re-probed.
