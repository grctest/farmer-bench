# Stage 3: Capacity in bunches and the entry gate

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_storage action=hold_flowers` handled in `storageToolEntries` (order 25) |
| Reachable | PASS | lot must exist, be a flower lot in `bunch` units, positive quantity, serviceable cooler |
| Executed | PASS | `holdFlowers` → `flowerCoolingGate` → `flowerCoolerCapacityGate` → inventory mutation |
| Effective | PASS | state-derived load counts bunches from inventory; capacity 2,400; setpoints stamped on lot |
| Observable and recoverable | PARTIAL | `COOLER_FULL` carries capacity detail but the code is unregistered and no partial fill exists |
| Settled and durable | PASS | `assertStorageAssignments` checks unit match and occupancy vs `structure.capacity` |
| Repeatable and economical | PARTIAL | re-holding the same lot is idempotent; over-capacity lots cannot be partially accepted |

## Trace

- **Entry action:** `src/farmbench/tools/registry/storage.ts#holdFlowers` (lines ~1758–1866), dispatched from `storageToolEntries` line ~2391. It resolves `lotId` from state (no caller quantity), requires `isFlowerLot(lot) && lot.unit === FLOWER_SALE_UNIT`, positive integer quantity, then `flowerCoolingGate(state)`.
- **Bunch counting:** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerLoadBunches` (line ~401) sums `lot.storageStructureId === structureId && lot.unit === 'bunch' && isFlowerLot(lot) ? lot.quantity : 0`. `#flowerCoolerCapacityGate` (line ~506) derives `remainingBunches = max(0, capacityBunches - heldBunches)` and refuses a request that is non-integer, non-positive or greater than remaining, returning `COOLER_FULL` with `requestedBunches`, `capacityBunches`, `heldBunches` and `remainingBunches`.
- **Caller forgery:** quantity comes from persisted `lot.quantity`; caller `holdingTempC`, `temperatureC`, `holdingRhPct`, `relativeHumidityPct`, `grade`, `priceCents` are explicitly echoed in `ignoredArgs`. Caller `quantity` is neither read nor echoed (minor policy drift, folded into FC3-INVARIANT-GAP scope).
- **Partial fill:** a partially full cooler with 100 free bunches refuses a 500-bunch lot wholesale; no `split` action exists in `storageToolEntries` (FC3-NO-PARTIAL-FILL).
- **Full-cooler notice:** `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` emits `flower_capacity:<id>:COOLER_FULL` with `held/capacity` and `enablingTool: 'sell_product'`; `holdFlowers` returns unchanged state on refusal.
- **Persistence/invariants:** on success the lot gets `storageStructureId`, `handlingClass: FLOWER_HANDLING_CLASS`, `holdingTempC`, `holdingRhPct`, and first `storedYearIndex`/`storedDay`. `assertStorageAssignments` validates `capacityUnit === lot.unit` and `occupied <= structure.capacity` (which equals `bunchCapacity` for the cooler).
- **Code registration:** `COOLER_FULL` is not in `tool-codes.ts` → dispatcher returns `HARNESS_ERROR` (FC3-COOLER-CODES-UNREGISTERED, Critical).

## Entity-specific checks

- Capacity measured in bunches, not bu/cwt: **yes** (source-verified).
- Over-capacity refused with specific non-destructive reason: **handler yes / dispatcher no** (FC3-COOLER-CODES-UNREGISTERED).
- Partial remaining capacity accepted: **no** (FC3-NO-PARTIAL-FILL).
- Full cooler produces a next-step notice: **yes** (alert), but hint points to `sell_product` rather than a florist outlet/split (FC3-HINT-OVERRIDE).

## Findings

- FC3-COOLER-CODES-UNREGISTERED (Critical), FC3-NO-PARTIAL-FILL (Medium), FC3-HINT-OVERRIDE (Medium), FC3-HOLD-FLOWERS-ALIAS (High, stage 8). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
