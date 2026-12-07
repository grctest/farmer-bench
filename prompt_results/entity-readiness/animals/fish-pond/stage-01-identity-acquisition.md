# Stage 1 - Identity and acquisition: a bounded enterprise

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Enterprise, not species | fish has no animal-catalog id; constants live in `src/farmbench/engine/animal-enterprises.ts` | source-verified |
| Capital | `POND_CAPITAL_CENTS_PER_ACRE = 400_000` | source-verified |
| Stock/feed | `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100` | source-verified |
| Ceilings | `MAX_FISH_PONDS = 20`, `MAX_FINGERLINGS_PER_ACRE = 500` | source-verified |
| Acquisition tool | `build_fish_pond`, `stock_fish_pond` in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| Caller cannot bypass | capacity computed from pond acres (`Math.max(1, acres * MAX_FINGERLINGS_PER_ACRE)`), not a caller label | source-verified |

## Findings

None new. Pond capital is an asset; over-stocking is computed from persisted acreage.
