# Stage 2 - Work enabled and compatibility

## Stage question

The pivot carries `irrigate_run` and `winterise_irrigation`. Does `checkMachineConfigure` bind it only to a specific installed field, does an irrigation order name that field rather than a caller-supplied arbitrary target, does an `irrigate_run` order actually change the field water balance through the crop decision path, and can a pivot installed on field A irrigate field B without an explicit reinstallation path?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Bound machine must carry the operation | `src/farmbench/engine/scheduler/machine-capability.ts:1021-1041` (`IMPLEMENT_INCOMPATIBLE`) | source-verified | Confirmed |
| Wrong-field gate exists | `machine-capability.ts:334-350` (`WRONG_FIELD`, enabling `configure_machine`) | source-verified | Confirmed |
| Field stamp is written by configure | `src/farmbench/tools/registry/machinery-configure.ts:107-115` | source-verified | Confirmed |
| Field stamp is optional | `machine.installedFieldId !== undefined` guard at `machine-capability.ts:336` | source-verified | **IP-M2** |
| Irrigation order targets a field | `src/farmbench/tools/registry/field-work.ts:452-472` (`irrigate_field`) | source-verified | Confirmed |
| Order changes soil water | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (`:1594-1800`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `configure_machine`, `irrigate_field`, `winterise_irrigation`, `inspect_pivot`.
2. **Schema** - `fieldId`, `mm`, `machineId`, `operator`.
3. **Handler** - `createIrrigateWorkOrder` plus `assertIrrigationOrderGates` (`field-work.ts:466-470`).
4. **Engine mutation** - `applyIrrigateCompletion` adds effective mm to `field.soil.waterMm` and consumes the right.
5. **Scheduler/Night** - capability check binds the pivot and operator; `applyIrrigateCompletion` runs at completion.
6. **Observation** - `get_field_status`/`inspect_pivot` expose soil water and uniformity.
7. **Ledger/NAV** - electricity expense posted at settlement.
8. **Invariants** - `installedFieldId` must be a known field.

## Source-verified specifics and gaps

- Once configured, a pivot on field A is refused on field B with `WRONG_FIELD` and an explicit `configure_machine` recovery.
- **IP-M2**: because the stamp is optional, a freshly bought pivot (no `installedFieldId`) can irrigate any field on its first order. The "installed per field" identity is therefore not enforced at acquisition.
- The order does change the field water balance through the crop decision path, not a caller label.
