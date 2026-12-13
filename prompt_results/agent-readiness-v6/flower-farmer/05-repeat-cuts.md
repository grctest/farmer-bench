# Stage 5 - Repeat cuts

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** The cut counter is persisted on the stand, a non-final cut resets the stand for regrowth rather than terminating it, each cut charges its own labour and mints its own lot, and the final cut clears the stand and writes one field-history row.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | cut counter | - | `flowerCutCycleForYear` | `cutsThisYear` | - | `flowerCutting` | - | - | `flower-contract.ts#flowerCutCycleForYear` | source-verified |
| Effective | regrowth | - | - | stand planted, GDD 0, quality 1 | agronomy tick | stand | - | - | `crop-completion.ts:1570-1598` | source-verified |
| Effective | final cut | - | - | stand cleared + history | - | `fieldHistory` once | - | - | `crop-completion.ts:1566-1569` | source-verified |
| Effective | per-cut labour | - | `postFlowerCutLabour` | once per cut key | - | posting key | - | wages | `engine/labor.ts:235+` | source-verified |
| Effective | unique lots | order id | - | `FL-<order.id>` per cut | - | inventory | - | lot value | `crop-completion.ts:1538-1540` | source-verified |
| Zoned | zone cuts | `harvestZone` | zone path | `-cutN` lot id + cutNumber | - | zone history per cut | - | zone labour key | `crop-zones.ts#harvestZone`; `crop-zone-commit.ts:702` | source-verified |
| Executed | exhausted cycle | `flowerHarvestReady` | - | refuses | - | cut count | - | - | `flower-contract.ts#flowerHarvestReady` | source-verified |

## Trace

- `cutsThisYear` is read from the persisted cutting state, incremented at completion and written back on a non-final cut; `finalCut` is `cutsThisYear >= expectedCutsPerYear` (`crop-completion.ts:1525-1530`).
- A non-final cut resets stage, GDD, daily and cumulative quality, yield and nutrient uptake while keeping the stand (`crop-completion.ts:1570-1598`). A grain-style termination does not occur.
- The final cut removes the stand and writes history once per crop year with cumulative bunch yield (`crop-completion.ts:1566-1569`; `field-history.ts#withFieldHistoryOncePerCropYear`).
- Zoned cuts mint `-cutN` lots with a `cutNumber` and append one history row per cut (`crop-zones.ts#harvestZone`), booking labour through the same authority keyed by field and zone (`crop-zone-commit.ts:702`).
- The readiness gate refuses a stand that is not flowering, outside a cut window or at the annual cut limit (`flower-contract.ts#flowerHarvestReady`), and completion re-checks it.

No finding at this stage.
