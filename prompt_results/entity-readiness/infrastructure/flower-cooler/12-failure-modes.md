# Stage 12: Failure modes and recovery

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | every guard has a registered result code in the handler source |
| Reachable | PARTIAL | handlers are reachable, but two cooler-specific codes are unregistered at the dispatcher |
| Executed | PASS | handlers return unchanged state on rejection; no half-application at source |
| Effective | PARTIAL | cash/asset minting guarded; failure decay and disposal cleanup incomplete |
| Observable and recoverable | FAIL | `HARNESS_ERROR` substitution and misrouted enabling hints |
| Settled and durable | PARTIAL | once keys protect postings; stale asset after disposal |
| Repeatable and economical | NOT VERIFIED | no seeded guard battery executed |

## Trace / guard battery

| Guard | Source authority | Source result | Wire result |
|---|---|---|---|
| Insufficient cash | `structures.ts#build_structure` lines ~398–407; `infrastructure.ts#repair_infrastructure_asset` lines ~384–393 | `INSUFFICIENT_CASH` + `borrow_operating_line`, state unchanged | registered code, non-destructive |
| Duplicate build | `structures.ts` ~390–396 and `buildFlowerCoolerStructure` ~584–591 | `DUPLICATE_STRUCTURE` / `RangeError` before ledger write | non-destructive |
| Over-capacity entry | `infrastructure-assets.ts#flowerCoolerCapacityGate` ~521–539 | `COOLER_FULL` with capacities, state unchanged | **unregistered → HARNESS_ERROR** |
| Failed cooler entry | `#flowerCoolingGate` ~458–471; `holdFlowers` ~1792–1799 | `COOLING_REQUIRED`, hint overwritten to `hold_flowers` | **unregistered → HARNESS_ERROR** |
| Warm hold | no correction action; `holdFlowers` ignores caller temp/RH | silently uses 3.5 °C/92.5 % | FC3-FIXED-SETPOINTS |
| Power/weather damage | `events.ts#applyStructureWeatherDamage` ~1189; `infrastructure-service.ts#infrastructureFieldGate` | storm write-down; cold-store factors dead | FC3-COLD-STORE-FLAG-DEAD |
| Out-of-window repair | `infrastructure.ts#repair_infrastructure_asset` ~377–383 | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | non-destructive |
| Rejected cull sale | `market-channels.ts#gradeAccepted` ~672–674 | `UNACCEPTED_GRADE`, no cash/inventory move | registered code |
| Stale structure after disposal | `structures.ts#sell_structure` ~307–338 | structure removed, linked asset retained | FC3-STALE-ASSET-AFTER-SALE |

- **No minting:** build/debit, repair and sale postings are balanced (`postLedgerEntry` rejects unbalanced entries); capacity gate and sale grade gate return the original state reference on refusal (source-verified).
- **No half-applied cooling:** `holdFlowers` writes the entire `storageQuality` stamp in one replacement state; repeated holds on the same lot are idempotent via `alreadyHeld`.
- **No stranding:** an over-capacity lot remains in inventory unchanged; a failed cooler leaves already-held lots in place but they no longer gain the grade-preservation benefit (decay defect), and sale may refuse them with an unregistered code.
- **Rejected sale of cull lot:** `UNACCEPTED_GRADE` is registered and handled with a `cullOutlet` hint; `flower_cull` accepts only cull bunches.

## Entity-specific checks

- Each rejection specific and non-destructive: **handler yes / wire no for the two cooler codes**.
- Disclosed next enabling tool: **partial** (alias misroute + override).
- No path mints cash, duplicates the asset, half-applies cooling or strands bunches: **mostly yes**, except NAV double count and stale asset after disposal.

## Findings

- FC3-COOLER-CODES-UNREGISTERED (Critical), FC3-HOLD-FLOWERS-ALIAS (High), FC3-STALE-ASSET-AFTER-SALE (High), FC3-FAILED-COOLER-NO-DECAY (High), FC3-FIXED-SETPOINTS (Medium), FC3-HINT-OVERRIDE (Medium). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
