# Stage 2 - Capability and compatibility

Verdict: **Partially functional** (source-verified). Finding GH-09 (High).

## Claim under test

The header works only on a combine and only covers corn, corn_early, sorghum and sunflower; `headerCoversCrop` is true for those four and false for soybean/winter_wheat/oats/barley/canola/dry_bean; the one-hour switch is charged; the schema admits the header; the 6.1 m / 8 kph rating reaches capacity.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Combine-only mount | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885) refuses a combine-mount header when `powerUnitKind !== 'combine'` (`IMPLEMENT_INCOMPATIBLE`) | source-verified |
| Four-crop scope | `#headerCoversCrop` (1020-1026); catalog 828; order creation `src/farmbench/tools/registry-work-order-harvest.ts` 401-455; activation `src/farmbench/tools/registry-work-order-activation.ts` 1430-1455 | source-verified |
| False for small grains/soybean | Literal `includes` against `[corn, corn_early, sorghum, sunflower]` returns false for all six grain-header crops | source-verified |
| One-hour switch | `#HEADER_SWITCH_HOURS` (816) = 1 in `checkMachineConfigure` 995-1000; charged by `configure_machine` (machinery-configure.ts 599-655) and consumed from field hours by `src/farmbench/engine/scheduler/index.ts` 1084-1095 | source-verified |
| Schema | `configure_machine` headerId/header_id (machinery-configure.ts 79-80); activation headerId/header_id (registry-work-order-activation.ts 1308) | source-verified |
| Width/speed capacity | `src/farmbench/tools/registry-work-orders.ts` 930-980 uses the header row's 6.1 m and 8 kph; caller geometry ignored | source-verified |
| No silent correction | Order creation refuses an incompatible header unless explicit `mismatchOverride`; activation re-checks scope | source-verified |

## GH-09 (High): header binding is catalog-only, not fleet-backed

`configure_machine` (machinery-configure.ts 172-201) and `activate_work_order` (registry-work-order-activation.ts 1400-1455) resolve the header from `catalogMachines` only. The attachment branch requires an owned fleet record, but the header branch does not. `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts` 199-236) checks the header's grounded state only if a fleet record exists, and `workingHeaderMachineId` (`machinery-system.ts` 240-257) then gives it no wear. So `corn_header_8row` can be mounted and used without the 2,200,000c / 1,155,000c purchase or 49,500c/month lease and without the 7-day lead.

Fix: require a delivered, serviceable fleet record for the header id in both resolvers (accepting machineId or equipmentId), with `UNKNOWN_MACHINE`/`MACHINE_NOT_DELIVERED`/`MACHINE_LAID_UP`/`MACHINE_OUT_OF_SERVICE` and the enabling tool. Positive regression: owned delivered header binds and wears. Negative: catalog-only id is refused; no activation, cash unchanged.

## Notes

- Mount and scope gates themselves are correct and catalog-driven.
- `corn_early` being listed explicitly is what keeps it covered; there is no alias expansion that could add soybean.
