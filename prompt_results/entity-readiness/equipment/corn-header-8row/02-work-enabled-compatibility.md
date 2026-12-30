# 02 — Capability and compatibility

## Scope

Mount only on a combine; cover corn, corn_early, sorghum and sunflower only;
refuse soybean / winter_wheat / oats / barley / canola / dry_bean; charge one
hour of operator time when swapping grain header → corn header; admit the
header choice in the tool schema; deliver 6.1 m / 8 kph into capacity math.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Combine-only mount | `configure_machine` | `src/farmbench/engine/machinery.ts#checkMachineConfigure` header mount branch; `src/farmbench/tools/registry/machinery-configure.ts` | source-verified; committed-artifact `equipment-corn-header-8row.test.ts` F-04 | Pass — `headerMount === 'combine' && powerUnitKind !== 'combine'` returns `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" |
| Crop compatibility | `headerCoversCrop` | `src/farmbench/engine/machinery.ts#headerCoversCrop`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` | source-verified; committed-artifact F-05 | Pass — true for corn/corn_early/sorghum/sunflower; false for soybean/small grains |
| Header on non-combine at configure | `configure_machine` | `machinery-configure.ts` (catalog `kind !== 'header'` refused, then `checkMachineConfigure`) | source-verified | Pass — `IMPLEMENT_INCOMPATIBLE` |
| Wrong header not silently corrected | `configure_machine` / `harvest_field` | `machinery-configure.ts`; `src/farmbench/tools/registry-work-order-harvest.ts` | source-verified; committed-artifact F-05 | Pass — wrong crop header returns `IMPLEMENT_INCOMPATIBLE` unless `mismatchOverride: true` (priced) |
| One-hour header switch | `configure_machine` | `src/farmbench/engine/machinery.ts#HEADER_SWITCH_HOURS` (1) → `checkMachineConfigure` `switchHours`/`switchKm` → `switchHoursPending` | source-verified; committed-artifact F-02 | Pass — grain→corn charges 1 h and 8 km; identical configure charges 0; bound active order accrues `switchHoursPending` and the scheduler consumes it (`scheduler/index.ts` switch debit) |
| 6.1 m × 8 kph capacity | `harvest_field` | `src/farmbench/tools/registry-work-orders.ts` harvest capacity row (`headerRow.working_width_m`, `working_speed_kph`), `planOperation` | source-verified; committed-artifact F-03 | Pass — caller geometry ignored and echoed in `ignoredArgs`; rate matches 6.1 m / 8 kph |
| Schema admits header choice | `configure_machine`, `harvest_field` | `src/farmbench/tools/registry/field-work.ts` harvest schema (`headerId`, `mismatchOverride` admitted); `configure_machine` generated schema admits `headerId`/`machine_id` but not camelCase `machineId` | source-verified | Partial — find CH-03 (configure schema omits combine-setting keys) |
| Ownership of bound header | `activate_work_order` | `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding` header branch resolves against catalog, not fleet | source-verified | **Finding CH-01 (High)** — a catalog header can be bound without an owned delivered fleet record |

## Trace

`configure_machine` resolves the requested header from the owned fleet and
catalog (`resolveFleetBinding` requires an owned machine record), checks it is
a header, checks `headerCoversCrop` when `cropId` is given, then
`checkMachineConfigure` validates mount, capability and switch time. On a live
bound order it adds `switchKm` and `switchHoursPending` and charges the assigned
worker `updateWorkerDay`. Capacity comes from the catalog header row:
`working_width_m: 6.1`, `working_speed_kph: 8`, passed to
`planOperation` with `baseEfficiency: 0.8`.

The activation path (`resolveMachineBinding` in
`registry-work-order-activation.ts`) is asymmetric: `attachmentId` is resolved
against `state.machinery.machines` (owned, delivered, grounded/laid-up checked),
but `headerId` is resolved against the catalog `machines` array only. No
`machineDelivered`, `machineGrounded`, or ownership check exists on that
branch, and `machine-capability.ts` only runs header-fleet checks when an
owned record is found.

## Defects

- **CH-01 (High)** — `headerId` on activation is catalog-resolved, not
  fleet-resolved; a header can be used without owning or receiving it and takes
  no wear if no fleet record exists.
- **CH-03 (Medium)** — provider schema for `configure_machine` does not list
  combine-setting fields (see stage 04) or camelCase `machineId`; validation
  accepts them via `validationInputSchema`.

## Runtime status

Not re-probed.
