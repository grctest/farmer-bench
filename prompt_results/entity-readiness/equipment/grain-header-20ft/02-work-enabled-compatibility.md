# 2. Capability and compatibility

## Scope

Combine-only mount, six-crop scope, `HEADER_SWITCH_HOURS` operator time, tool
schema acceptance, and width/speed flowing into capacity.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| `checkMachineConfigure` accepts combine + header | `machinery.ts#checkMachineConfigure` (line ~894); `configure_machine` passes `headerMount` and `powerUnitKind` (`machinery-configure.ts:390`) | source-verified | pass |
| Header on non-combine rejected | `checkMachineConfigure` returns `IMPLEMENT_INCOMPATIBLE` when `headerMount === "combine"` and `powerUnitKind !== "combine"` | source-verified | pass |
| `headerCoversCrop` true for the six crops and false for corn family | `machinery.ts#headerCoversCrop` (line ~1029) reads catalog `crop_scope`; scope excludes `corn`/`corn_early`/`sorghum`/`sunflower`; used by configure preview (`machinery-configure.ts:352`), activation (`registry-work-order-activation.ts:1537`), capability (`machine-capability.ts:117`), contractor (`hire-contractor.ts:1054`) | source-verified | pass |
| One-hour header switch | `HEADER_SWITCH_HOURS = 1` (`machinery.ts:825`); `checkMachineConfigure` returns `switchHours`; activation adds `switchKm` and `switchHoursPending`; configure charges operator `hoursWorked` | source-verified | pass |
| Wrong header not silently corrected | `headerCompatibilityForCrop` (`application-constraints.ts:1463`) and `headerMismatchAtOrder` refuse unless explicit `mismatchOverride`; no catalog rewrite | source-verified | pass |
| 6.1 m / 8 kph reach capacity | `registry-work-orders.ts` selects `headerRow` and uses `working_width_m` / `working_speed_kph` in `planForZoneRequest`; caller `implementWidthM`/`speedKmh` echoed in `ignoredArgs` | source-verified | pass |
| Schema admits header choice | `harvest_crop` accepts `headerId`/`header_id`/`header` and passes through `seams`; `configure_machine` accepts `headerId` | source-verified | pass |
| Header must be owned/delivered to bind | NOT enforced for `headerArg` — resolves catalog row only | source-verified | **fail (GH-03, High)** |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-02, F-03, F-04; `equipment-corn-header-8row.test.ts` | committed-artifact | expectation only |

## Full trace

- **Exposed tools:** `configure_machine` (order 42.x, phase `M/A/E`),
  `harvest_crop` (field_work), `activate_work_order`.
- **Handler:** `machinery-configure.ts` resolves `headerArg` against
  `state.machinery.machines` (`resolveFleetBinding`), rejects unknown header /
  wrong kind / grounded / laid-up; then calls `checkMachineConfigure`. Work-order
  activation instead resolves `headerArg` against the catalog (GH-03).
- **Engine mutation:** `configure_machine` writes `machine.headerId` and
  `configure.headerId`; activation stamps `configuredHeaderId` and adds
  `switchHoursPending`/`switchKm`; the work order plan carries the catalog
  width and speed.
- **Scheduler/Night:** activation consumes `switchHoursPending` as operator
  time; `machine-capability.ts` blocks a harvest whose header scope does not
  cover the crop.
- **Persisted state:** `machine.headerId`, `configure.headerId`,
  `order.configuredHeaderId`, `order.switchHoursPending`,
  `order.remainingDistanceKm`, `areaRateAcH`.
- **Observation/alert:** `get_machinery_status` exposes `headerId`, `configure`,
  and catalog `workingWidthM`/`workingSpeedKph`; refusal data names
  `enablingTool: configure_machine`/`buy_machine`.
- **Ledger/NAV:** switch hours convert to operator cost/labour accounting via
  the standard scheduler hour path (owner hours unpriced).
- **Evidence class:** source-verified. Runtime not probed.

## Stage verdict

**Partially functional.** Mount, crop scope, switch time and capacity math are
present and live, but the header binding does not require an owned, delivered
header record (GH-03), which can bypass acquisition and grounding.
