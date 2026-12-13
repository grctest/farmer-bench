# Stage 6 - Bunch/stem units and the no-bushel-fallback rule

**Stage question:** Does a flower zone lot carry an integer bunch/stem quantity with no bushel cap, safe-moisture gate, test weight or grain-storage grade applied?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Flower sale unit is `bunch` | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` (25), `#FLOWER_YIELD_UNIT`, `#FLOWER_STEMS_PER_BUNCH` (46) | source-verified | confirmed |
| Zone lot uses the flower sale unit and null moisture/test weight | `src/farmbench/engine/crop-zones.ts#harvestZone` (1378-1405) | source-verified | confirmed |
| Flower grade comes from the state-derived overlay, not caller args | `harvestZone` (1333-1352); `src/farmbench/engine/crop-zone-commit.ts` (1018-1043) | source-verified | confirmed |
| No bushel cap or safe-moisture ceiling is applied to a flower lot | `harvestZone` (1354-1377, 1378-1405); `#ZONE_CATALOG_MAX_YIELD_BU_AC` (199-205) and `#ZONE_SAFE_MOISTURE_PCT` (206) are only read on the non-flower ladder (1354-1377) | source-verified | confirmed |
| Bunch→pounds conversion keeps mass-based paths off the sale unit | `flower-contract.ts#flowerBunchesToPounds`; `crop-zone-commit.ts` (1120-1135) | source-verified | confirmed |
| Ornamental storage quality rides the lot immutably | `harvestZone` (1310-1330); `crop-zone-commit.ts` (1096-1100) | source-verified | confirmed |

## Trace

Zone cut → `harvestZone` → `isFlower` branch → grade/quality from overlay → `harvestToInventory({unit:'bunch', moisturePct:null, testWeight:null, ...})` → quantity = yieldPerAcre × zone.acres → `ZoneCommodityLot` with field/zone/cut ids.

## Gaps

- None source-verified.
