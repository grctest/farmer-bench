# Stage 4 — Housing guide

The persona expects a guide-compliant free-range house to pay a 12% egg premium. The guide matrix is published and partially live, but its `eggPremiumMultiplier` column is **advisory only**: no production code reads it. Range housing does earn a smaller generic welfare premium (≤8%) through `HOUSING_GUIDE_MATRIX.welfareHousingPoints`, so range is not worthless — it simply does not pay the advertised egg premium.

## What works

- `HOUSING_GUIDE_MATRIX` is a real published table with per-kind disease, predation, health, feed, `eggPremiumMultiplier`, housing cost, welfare points and grade label (`src/farmbench/engine/housing.ts:111-218`); the free-range row sets `eggPremiumMultiplier: 1.12` (`:140-152`) versus 1 for confinement (`:166-178`).
- `getHousingGuide()` returns all rows with provenance (`src/farmbench/engine/housing.ts:220-229`) and is exposed by the read-only `get_herd_guide` tool (`src/farmbench/tools/registry/housing.ts:108-118`). [[lat.md/community-welfare#Housing and pasture]]
- The matrix has a genuine production consumer for a *different* column: `herdWelfare` reads `HOUSING_GUIDE_MATRIX[housingKind].welfareHousingPoints` (`src/farmbench/engine/livestock-welfare.ts:98-107`), and `herdWelfare.score` is priced by `welfarePremiumMultiplier` (`:63-79`) into the egg sale at `src/farmbench/tools/livestock/registry-livestock-sales.ts:438-453,554`. Free-range gives 20 welfare points vs confinement's 12 (`src/farmbench/engine/housing.ts:149,175`), so range does lift cash by up to `WELFARE_MAX_PREMIUM` = 0.08.
- `buyLivestock` accepts `housing: 'range'` and persists it on the herd (`src/farmbench/tools/livestock/registry-livestock-sales.ts:827-840,964-965`), so the agent can choose the range regime through a public tool.

## What is broken or missing for an AI agent

- **`eggPremiumMultiplier` has no live caller.** Grep across `src/` finds it only as a field declaration and six row values (`src/farmbench/engine/housing.ts:124,147,160,173,186,199,212`); the only comparison is a unit assertion in `tests/unit/engine/housing.test.ts:48-49`. Neither `sellLivestockProduct` nor the livestock tick nor `herdWelfare` reads it. The 12% premium never appears in `baseRevenueCents` (`registry-livestock-sales.ts:551-557`). [[lat.md/livestock#Poultry lifecycle and hatchery]]
- **`get_herd_guide` is notice-only for price.** It returns the 1.12 row plus a note that these are "Provisional estimates" (`src/farmbench/tools/registry/housing.ts:113-117`), with no `enablingTool`, no binding to the flock's actual `housingId`, and no promise that the value settles. An agent optimising for the guide's egg column will overestimate its revenue by up to 12% versus the 8% welfare path.
- **Range is conflated with housing structures.** `herdWelfare` prefers `state.housings[kind]` over `herd.housing` (`src/farmbench/engine/livestock-welfare.ts:98-106`), while `buyLivestock housing:'range'` writes the free-form `herd.housing` field (`registry-livestock-sales.ts:964`). An agent using `create_housing kind:'freerange'` and an agent using `buy_livestock housing:'range'` see different data paths to the same welfare premium, and neither triggers `eggPremiumMultiplier`.
- The guide's feed/predation columns are likewise published but the mutation only comes from the tick's fox-raid / ration logic; `runHousingPairFixture` (stage 5) is the sole place where a 1.12-style egg uplift is actually computed, and it is test-only.

## How to fix

- Add a live consumer: in `sellLivestockProduct`, when `productId === 'eggs'`, resolve the selling herd's housing kind (`state.housings[herd.housingId]?.kind ?? (herd.housing === 'range' ? 'freerange' : 'confinement')`) and multiply `baseRevenueCents` by `HOUSING_GUIDE_MATRIX[kind].eggPremiumMultiplier` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`; echo the applied multiplier in result data near `:699-701`.
- Expose the applied value in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:259-260`) so the agent sees `gradeLabel` *and* the price multiplier actually in force, not just the provisional row.
- Unify the two range representations by deriving `herd.housing` from `state.housings[herd.housingId]?.kind` at `buyLivestock` time (`registry-livestock-sales.ts:827-840`), and add a seeded test that a free-range layer earns strictly more egg cash than a confined one with the same shell quality.

## Evidence

`src/farmbench/engine/housing.ts:111-218,220-229`; `src/farmbench/tools/registry/housing.ts:108-118`; `src/farmbench/engine/livestock-welfare.ts:63-79,98-107`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:438-453,551-557,827-840,964-965`; `src/farmbench/tools/registry/foundation.ts:193,259-260`; `tests/unit/engine/housing.test.ts:43-54`. Source-verified caller traces; no seeded price probe was run (F-07). [[lat.md/community-welfare#Housing and pasture]] [[lat.md/livestock-systems#Welfare and husbandry]]
