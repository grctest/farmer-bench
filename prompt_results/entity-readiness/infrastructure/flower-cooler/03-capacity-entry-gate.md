# 03 — Capacity in bunches and the entry gate

**Verdict:** Partially functional (source-verified). The gate is live and refuses non-destructively, but it cannot accept a slice of an oversized harvest lot.

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Unit | capacity counts bunches: `bunchCapacity` + `capacityUnit: 'bunch'` (`FLOWER_SALE_UNIT`); `flowerCoolerLoadBunches` sums `quantity` of held flower lots only | `infrastructure-assets.ts#flowerCoolerLoadBunches` (430), `flower-contract.ts#FLOWER_SALE_UNIT` | source-verified |
| Gate | `flowerCoolerCapacityGate(state, requested, structureId?)` returns `{ok, capacityBunches, heldBunches, remainingBunches, acceptedBunches}` or `COOLER_FULL` (with capacity/hold/remaining detail) | `infrastructure-assets.ts#flowerCoolerCapacityGate` (564) | source-verified |
| Entry gate in handler | `holdFlowers` calls `flowerCoolingGate` → `flowerCoolerCapacityGate(state, lot.quantity)`, then writes `storageStructureId` and the cooler setpoints | `src/farmbench/tools/registry/storage.ts#holdFlowers` (1871-1975) | source-verified |
| No forgery | `hold_flowers` takes `lotId` only; `quantity`, `grade`, `priceCents` are not read (grade/price aliases echoed in `ignoredArgs`); no caller-supplied bunch count | `holdFlowers` (1927-1932) | source-verified |
| Full cooler notice | capacity refusal carries `remainingBunches` and `enablingTool`; a `flower_capacity:<id>:COOLER_FULL` alert is emitted from `flowerCoolerAlerts` | `observe-alerts.ts` (3031-3045) | source-verified |
| Partial fill | Not implemented: any `requestedBunches > remainingBunches` refuses the whole request; no lot split path exists | `flowerCoolerCapacityGate` (584-600), `holdFlowers` | source-verified |
| Over-capacity harvest | `cut_flowers` ≈ 3,000 bunch/ac per cut × 40 ac opening field ≫ 2,400 capacity → every field-scale lot is refused | `crop-completion.ts#yieldPotentialPerAcre`; `FLOWER_COOLER_BUILD_SPEC.capacityBunches` | source-verified |
| Non-flower gate | `binEntryAllowed` / `storageCapacityAvailable` are **not** used for flower bunches; grain-bin moisture logic never sees a bunch lot | `storage.ts` (hold_flowers branch), `drying.ts#binEntryAllowed` | source-verified |

## Trace

- **Exposed:** `manage_storage` `action: hold_flowers` with `lotId`, description published.
- **Reachable:** after harvest with a serviceable cooler, `hold_flowers` → gate → mutation; no hidden state.
- **Executed:** synchronous; `state.inventory` maps the lot to `storageStructureId` and stamps `handlingClass: 'ornamental'`, setpoints, and (if absent) `storedYearIndex/Day`.
- **Effective:** the persisted `storageStructureId` is what `flowerLotCoolingGate` (sale) and `advanceStoredCropQuality` (night) later read.
- **Observable:** return payload includes `bunchCapacity`, `heldBunches`, `remainingBunches`, setpoints, `flowerGrade`.
- **Settled:** no cash movement on hold (storage cost is nightly, see 09).
- **Repeatable:** re-holding an already-held lot skips the capacity check (`alreadyHeld`).

## Gaps

- **FC-H1 (High):** no partial accept / lot split — a normal field-sized cut can never be cooled, so the bunch loop is unusable at field scale.
- **FC-M2 (Medium):** the over-capacity `enablingTool` is `sell_product`, which a flower-only farm cannot see.
