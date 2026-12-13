# Stage 2 - Capability and compatibility

Verdict: **Partially functional** (source-verified). Finding **GH-03** (High).

## Claim under test

The header mounts only on a combine, covers exactly its six small-grain/row crops, charges about one hour when swapped (e.g. from the corn header), admits the header through tool schemas, and lets its 6.1 m width / 8 kph rating drive capacity. A wrong header must not be silently corrected.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Combine-only mount | `src/farmbench/engine/machinery.ts#checkMachineConfigure` (885) refuses `headerMount === 'combine'` when `powerUnitKind !== 'combine'` with `IMPLEMENT_INCOMPATIBLE` | source-verified |
| Crop scope | `#headerCoversCrop` (1020-1026) is a direct `cropScope.includes(cropId)`; scoped at order creation (`src/farmbench/tools/registry-work-order-harvest.ts` 401-455) and activation (`src/farmbench/tools/registry-work-order-activation.ts` 1430-1455) | source-verified |
| One-hour switch | `#HEADER_SWITCH_HOURS` (816) = 1; `checkMachineConfigure` 995-1000 adds it when the header changes; `configure_machine` (machinery-configure.ts 599-655) charges the worker and stamps `switchHoursPending`; activation stamps it on the order (registry-work-order-activation.ts 1135-1148); the scheduler consumes it from field hours (`src/farmbench/engine/scheduler/index.ts` 1084-1095) | source-verified |
| Schema admits header | `configure_machine` headerId/header_id args (machinery-configure.ts 79-80); activation `headerId`/`header_id` (registry-work-order-activation.ts 1308) | source-verified |
| Width/speed capacity | `src/farmbench/tools/registry-work-orders.ts` 930-980: a mounted header row is the capacity row; width 6.1 and speed 8 kph are read from it, caller geometry ignored | source-verified |
| Wrong header not silently fixed | Order creation refuses incompatible headers unless `mismatchOverride`; activation re-checks scope | source-verified |

## GH-03 (High): header binding is catalog-only, not fleet-backed

Both `configure_machine` and `activate_work_order` resolve a header by catalog id alone:

- `src/farmbench/tools/registry/machinery-configure.ts` 172-201: `catalogMachines?.find(entry => entry.id === headerArg)` - no lookup in `state.machinery.machines`.
- `src/farmbench/tools/registry-work-order-activation.ts` 1400-1455: same catalog-only lookup; the attachment branch above it (1331-1365) *does* require an owned fleet record, but the header branch has no equivalent check.
- `src/farmbench/engine/scheduler/machine-capability.ts` 199-236: the grounded/out-of-service header check runs only if `state.machinery.machines.find(...)` matches. A catalog-only header id finds nothing and skips the check.
- `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` (240-257) likewise returns undefined, so the unowned header accrues no wear or breakage.

Consequence: an agent can mount and harvest with `grain_header_20ft` without paying the 2,800,000c (new), 1,470,000c (used) or 63,000c/month lease, and the 7-day lead is never observed. The capacity plan still uses the catalog 6.1 m / 8 kph. This is an economic bypass, not state corruption.

Fix: in both resolvers, require a matching fleet record for the header id (machineId or equipmentId), delivered (`machineDelivered`), not laid up and not grounded, returning `UNKNOWN_MACHINE`/`MACHINE_NOT_DELIVERED`/`MACHINE_LAID_UP` with `enablingTool: 'buy_machine'` or `'unlay_machine'`. Positive regression: owned delivered header binds and is stamped. Negative: catalog-only header id is refused and no order is activated.

## Notes

- The 8 kph travel rating also reaches switch distance through `travelSpeedKphFor` (`machinery.ts` 838-860) with an explicit 8 kph fallback.
- No finding on mount or scope: both gates are enforced from catalog data.
