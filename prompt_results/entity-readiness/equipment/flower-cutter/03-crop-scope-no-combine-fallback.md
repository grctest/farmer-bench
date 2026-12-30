# 03 — Crop scope and the no-combine-fallback rule

## Verdict for this stage

**Fully functional** for the no-combine / no-generic-mower rule. The advertised
`cut_flowers` operation itself is not schedulable (see FC-F2).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Scope helper | `src/farmbench/engine/machinery.ts#headerCoversCrop` (line 1029) | empty scope = general-purpose; non-empty must name crop | source-verified |
| Flower-specific header rule | `src/farmbench/engine/application-constraints.ts#flowerHarvestHeaderAllowed` | for flower crops requires explicit flower id; empty scope returns false | source-verified |
| Configure gate | `checkMachineConfigure` (line 894) | checks hp, capability, header mount; crop scope is enforced at activation with catalog row | source-verified |
| Activation verdict | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | shared by `activate_work_order` and scheduler dispatch | source-verified |
| Out-of-crop scope | `machineCapabilityVerdict` crop-scope branch | `CROP_SCOPE_MISMATCH` when bound implement scope excludes crop and no configured header | source-verified |
| Combine without header | `machineCapabilityVerdict` flower branch | `flowerCutterBound` requires `capabilities.includes("harvest")` **and** `crop_scope.includes(cropId)`; plain combine (`crop_scope: []`) fails → `IMPLEMENT_INCOMPATIBLE` "flower harvest requires a bound flower-scoped cutter" | source-verified |
| Grain/corn header | `flowerHarvestHeaderAllowed` | `grain_header_20ft` scope excludes `cut_flowers`; `corn_header_8row` scope excludes it → refused even with `mismatchOverride` | source-verified |
| Generic mower | same flower branch | a mower with empty/foreign scope fails `flowerCutterBound` | source-verified |
| Root-crop wrong scope | same verdict | `IMPLEMENT_INCOMPATIBLE` at booking and dispatch | source-verified |
| `flower_cutter` bind accepts harvest op | `checkMachineConfigure` capability check | `["harvest","cut_flowers"].includes("harvest")` true; `required_power_hp:55` enforced | source-verified |

## Trace (no-combine fallback)

1. A harvest work order is created for a stand whose `cropId` is `cut_flowers`
   (`registry-work-order-harvest.ts`). At creation time, a caller-supplied
   `machineId` is checked against the catalog scope: a combine (`crop_scope: []`)
   is not flagged by the empty-scope `wrongScope` rule here, but...
2. At activation and dispatch, `machineCapabilityVerdict` runs the flower branch
   (`isFlowerCropId(cropId)`):
   - It reads the bound header if any. A grain/corn header fails
     `flowerHarvestHeaderAllowed` → `IMPLEMENT_INCOMPATIBLE`.
   - It requires `flowerCutterBound` — at least one of `boundEquip`, `attachment`,
     `headerRecord` has `harvest` capability and a `crop_scope` that includes the
     flower crop. A combine (`[]`) does not; a generic mower (`[]` or foreign scope)
     does not. Only `flower_cutter` does.
3. Therefore a grain combine, corn header or generic mower cannot complete a stem
   cut, even with `mismatchOverride`. This is verified source-side.

## Gap (FC-F2)

`WORK_ORDER_OPERATIONS` (`src/farmbench/engine/scheduler/work-orders.ts:71`) has
`harvest`, not `cut_flowers`. Because `SPECIALTY_FOR_OPERATION.harvest` is
`machine_operator` (`src/farmbench/engine/scheduler/index.ts:249`), the crew that
actually settles a flower cut is a general machine operator, not a `flower_cutter`
specialist. `cut_flowers` appears only in `EQUIPMENT_OPERATIONS`, the equipment
capability list, and `HAND_HARVEST_LABOUR`/crop id lookups. This is a scheduler /
work-order gap rather than a combine-fallback gap.

## Proposed regression scenarios

- **Positive:** `deactivate` (or refuse) a combine for a `cut_flowers` harvest order
  with `headerId = grain_header_20ft`; expect `IMPLEMENT_INCOMPATIBLE`, no lot minted,
  stand intact.
- **Negative:** same order with a bound `flower_cutter`; expect `OK` and one bunch lot.
- **Scope:** an `operation: "harvest"` order for `corn` with a bound flower cutter must
  fail `CROP_SCOPE_MISMATCH` / `IMPLEMENT_INCOMPATIBLE`; a `cut_flowers` capability
  weapon like `mower` with empty scope must fail `flowerCutterBound`.
