# Stage 11 — Failure modes and recovery

**Verdict: Fully functional**

## Claim under test

Distinct failures — duplicate build, overfill, interrupted cure, frost/heat, failed store, cwt-vs-bu unit mismatch, double sale — each have a specific, non-destructive rejection code and a recovery path; `assertStateInvariants` conserves root weight, prevents a failed cellar storing at healthy decay, and prevents double sale; a rejected operation leaves cash, condition and inventory unchanged.

## Complete trace

| Failure | Specific code | Recovery / enabling tool | Evidence class |
|---|---|---|---|
| Duplicate build | `DUPLICATE_ID` (explicit id) / next free `ROOT-STORAGE-n` (implicit) | re-outline with the next returned id | source-verified |
| Overfill | `CAPACITY_EXCEEDED` with `capacityShortfallCwt`, `storageOverflowBu`, `enablingTool: build_root_storage` | build a larger store or split the lot | source-verified |
| Non-root lot into cellar | `NON_ROOT_CROP` / `INVALID_ROOT_UNIT` | use `store_grain` for grain | source-verified |
| Root lot into grain bin | `NON_GRAIN_STORAGE_PROFILE` | use `store_root_crop` | source-verified |
| Interrupted/wrong cure | `ROOT_STORAGE_SETTING_OUT_OF_BAND` + `INVALID_CLAMP_HOLD_DAYS` for out-of-band hold | `configure_root_store` re-cure; `manage_storage protect_clamp`; sell | source-verified |
| Clamp double-protection | `PRECONDITION_FAILED` (`clamp already protected`) with `enablingTool: manage_storage` | no second charge; continue holding | source-verified |
| Frost event | `ROOT_FROST_EXPOSURE` notice (real cwt loss) | "re-clamp or sell before further loss" via `protect_clamp` / `sell_spot` | source-verified |
| Failed store | condition ≤20; `rootStructureConditionFactor` ≥1.8× rot | construct work order → `repair_structure` | source-verified |
| cwt-vs-bu mismatch | `sell_spot` prices non-`bu` lots from catalog `base_price.unit` (cwt/t); no silent reinterpretation | source-derived price | source-verified |
| Double sale | `structureInUse` (`PRECONDITION_FAILED`) + `consumeInventoryQuantity` overdraw throw + invariant on dangling storage refs | draw/sell the inventory then re-list | source-verified |
| Invariant breach | dispatcher `VALIDATION_ERROR` / `INVARIANT_VIOLATION` with original state returned | fix the tool call | source-verified |

## Trace detail

- **Non-destructive rejection:** every handler above returns the original `state` on failure; the dispatcher commits only after `assertStateInvariants(nextState)` succeeds (`dispatcher.ts:1618–1639`). A rejected operation therefore leaves cash, condition and inventory unchanged.
- **Root weight conservation:** Night decay uses `keep = (1−targetLoss)/(1−previousLoss)` and rounds the new quantity; `consumeInventoryQuantity` caps at the lot quantity; `assertStorageAssignments` recomputes occupancy from persisted lots — no path mints cwt.
- **Failed cellar:** `rootStructureConditionFactor` is applied to root lots in `advanceStoredCropQuality`, so a failed store cannot keep healthy decay rates (RC-04 closed).
- **Double sale:** a lot sold via `sellSpotLot` leaves inventory, and `structureInUse` refuses to sell the cellar while stocked; the two assets cannot both be reported as live.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `operations.ts#build_root_storage` | duplicate/id guard | source-verified |
| `storage.ts#store_root_crop`, `#protectClampPaid` | overfill / protection codes | source-verified |
| `applyRootFrostExposure` | frost notice + recovery hint | source-verified |
| `rootStructureConditionFactor`, `repair_structure` | failed-store recovery | source-verified |
| `structureInUse`, `consumeInventoryQuantity`, `assertStateInvariants` | double-sale / invariant guards | source-verified |

## Gaps

None material. Recovery from a failed store is indirect (construct work order first — see stage 7) but the rejection names both enabling tools.

Back to the [pack index](README.md).
