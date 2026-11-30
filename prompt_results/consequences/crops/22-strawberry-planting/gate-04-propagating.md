# Gate 04 — Propagating (strawberry)

Damage reaches the NAV structure, owner-hour capacity, provisional lots, lien holders, and successor crops; block-to-block disease, stand loss, and block-level frost gating have no live coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action and schema | Establishment creates a `PERENNIAL-<fieldId>` NAV structure; removal releases it | `src/farmbench/engine/perennial-blocks.ts#blockStructureId`, `#establishBlock`, `#removeBlock` |
| Registration/availability predicate | Owner-hour cap couples every paid action to the shared daily labour pool | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`, `#PERENNIAL_OWNER_HOURS` |
| Handler | Sale checks the lien guard and re-discloses provisional tags on settlement | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#lienSaleGuard` |
| Engine mutation | Quality factor flows into quantity, grade, haircut value, and provisional tags in one chain | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Scheduler/Night caller | No scheduler/Night fan-out to other blocks, lots, successor crops, or fields found | Absent coupling recorded as S-ST-01/S-ST-02 |
| Persisted state | Successor rotations read the `orchard_replant` host group for strawberry | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` strawberry entry |
| Observation/alert | Frost, prune, thin, and harvest alerts name the affected field id and enabling tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Removal frees the field record and converts the worn structure to cash | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | Flower bunch lots are blocked from the fruit outlet by the shared bushel-only gate | `src/farmbench/engine/perennial-blocks.ts#FRUIT_FLOWER_LOT_CODE` |
| Ledger/NAV settlement | Structures aggregate into NAV; forced liquidation uses the same structures bucket | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` |

Verdict: Partially functional
Evidence class: source-verified; spread gaps are source-verified absent-callers.
