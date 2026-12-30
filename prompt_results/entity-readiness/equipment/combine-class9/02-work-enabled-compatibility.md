# 02 — Work enabled and compatibility

## Scope

Combine capabilities (`harvest`, `unload_grain`, `transport_machine`),
`checkMachineConfigure`, `headerCoversCrop`, the 18% mismatch path,
header switching cost, and whether a matched header produces persisted grain
inventory through `harvestToInventory`.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Capabilities | class-9 row declares `harvest`, `unload_grain`, `transport_machine`, 420 bu tank | `catalog/data/equipment.json` | source-verified |
| Configure | `checkMachineConfigure` enforces power, implement capability, header `mount: combine` (a tractor cannot claim a combine header), loader gates and switch math | `engine/machinery.ts#checkMachineConfigure` | source-verified |
| Crop scope | `headerCoversCrop` treats empty scope as general-purpose and otherwise requires the crop | `engine/machinery.ts#headerCoversCrop` | source-verified |
| Header preview | `configure_machine` refuses `IMPLEMENT_INCOMPATIBLE` when `headerHits` scope doesn’t cover the passed `cropId`; also refuses non-headers | `tools/registry/machinery-configure.ts` | source-verified |
| Header switch | `HEADER_SWITCH_HOURS = 1`; `SWITCH_TRAVEL_KMH = 8`; bound order gets `switchHoursPending = 1`; preview is `plannedOnly` | `engine/machinery.ts`, `registry/machinery-configure.ts` | source-verified |
| Mismatch price | `headerMismatchOutcome(false, priced)` = 18% field loss + 5% dockage; `headerMismatchAtOrder` refuses an unacknowledged mismatch | `engine/harvest.ts#headerMismatchOutcome`, `#headerMismatchAtOrder` | source-verified |
| Acknowledged mismatch | `mismatchOverride: true` stamps `effectData.headerMismatch`; capability gate permits binding; `harvestToInventory` drops 18% quantity and docks value | `engine/scheduler/machine-capability.ts`, `engine/harvest.ts#harvestToInventory` | source-verified |
| Harvest mint | `applyHarvestCompletion` calls `harvestToInventory` with the graded lot, header flags, combine loss and wet-holding clock | `engine/crop-completion-harvest.ts#applyHarvestCompletion` | source-verified |
| Tank fill | tank counter advanced by `min(capacity, tank + floor(harvestLogBushels))` | same | source-verified |
| **Headerless harvest** | With no configured header, a non-root grain harvest passes because `catalogScopedImplement` finds *some* catalog header; the combine’s own empty `crop_scope` covers everything | `engine/scheduler/machine-capability.ts` | source-verified (C9-06) |
| **Tank gate** | The 420 bu gate is checked only at order binding, not mid-pass; one pass mints the whole field lot | `engine/scheduler/machine-capability.ts`, `engine/crop-completion-harvest.ts` | source-verified (C9-04) |

## Findings

- **C9-06 (Medium):** headerless grain harvest is permitted; the header
  crop-scope and 18% mismatch gates can be bypassed by omitting a header.
- **C9-04 (High):** tank capacity does not gate a harvest pass.
- **C9-02 (High):** see stage 5 — leftover tank/lot mismatch strands grain.
- Note: `groundSpeedKph` combine settings affect loss only; the planner reads
  the header width/speed (`planForZoneRequest`), not the setting, so “higher
  speed → higher capacity” is not modelled.

## Status

- Capabilities, configure gate, header crop scope (when a header is bound),
  18% mismatch pricing, 1 h / 8 kph switch and `harvestToInventory` mint:
  **source-verified**.
- Required-header semantics and mid-pass tank capacity: **not satisfied**
  (C9-04, C9-06).
- Runtime: not probed.
