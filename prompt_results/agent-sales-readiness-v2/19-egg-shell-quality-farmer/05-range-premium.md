# Stage 5 — Range premium: is `RANGE_EGG_PREMIUM_PCT` applied to eggs sold, or only scored on paper?

## What the docs promise

[[lat.md/community-welfare.md#Community and welfare#Housing and pasture]]
publishes the free-range 1.12× egg premium as part of the live housing
trade-off (community-welfare.md:61-63).

## The constant and its callers

`RANGE_EGG_PREMIUM_PCT` is defined at
`src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` (grazing.ts:135):

```ts
export const RANGE_EGG_PREMIUM_PCT = eggPremiumMultiplierFor('freerange') - 1;
```

Every use in `src/`:

| Site | Context |
|---|---|
| grazing.ts:135 | definition |
| grazing.ts:1055 | inside `runHousingPairFixture` (`grazing.ts:937-1078`) |

`runHousingPairFixture` itself has **no caller in `src/`**; its only callers
are test files under `tests/unit/engine/housing-grazing.test.ts`. So
`RANGE_EGG_PREMIUM_PCT` is a published constant with no production caller: the
number is scored only in a fixture that the benchmark never runs. This is the
"uncalled premium" defect named in the audit brief.

## But the premium itself is live elsewhere

The free-range egg premium **does** reach a real sale, through a different
path:

```
HOUSING_GUIDE_MATRIX.freerange.eggPremiumMultiplier (housing.ts:196 = 1.12)
  → eggPremiumMultiplierFor (housing.ts:299-301)
  → eggHousingPremiumMultiplier (registry-livestock-sales.ts:313-327, call at 325-326)
  → sellLivestockProduct egg housing stage (registry-livestock-sales.ts:737-740)
  → settlementStageMultiplier (registry-livestock-sales.ts:1226-1230)
```

So the finding is specifically that `RANGE_EGG_PREMIUM_PCT` is dead, not that
the range premium is dead. An agent cannot use the constant, and the
"range premium is live in the pasture egg accrual" style of claim is not
supported by a production caller.

Runtime probe (pure helper, fixed inputs):

- `RANGE_EGG_PREMIUM_PCT` = `0.1200000000000001` (floating-point residue of
  `1.12 - 1`).
- `eggPremiumMultiplierFor('freerange')` = 1.12, `pasture` = 1,
  `confinement` = 1.
- `eggHousingPremiumMultiplier` for a pasture-housed layer = 1.12 (Stage 4,
  F4).

## Assessment

- **Exposed:** the guide row (`get_herd_guide`) publishes 1.12.
- **Functional:** the premium is applied at settlement through
  `eggHousingPremiumMultiplier`.
- **Dead:** `RANGE_EGG_PREMIUM_PCT` and `runHousingPairFixture`; the fixture's
  feed uplift (`RANGE_FEED_UPLIFT`, grazing.ts:133, used only at 1009) is also
  production-dead.

## Findings for this stage

- **F6 (Low):** `RANGE_EGG_PREMIUM_PCT` has no production caller; only the
  test-only `runHousingPairFixture` reads it, and its value carries a float
  residue.

## Fixes

- Delete `RANGE_EGG_PREMIUM_PCT` (the sale path already reads the matrix
  directly), or use it in the settlement stage instead of calling
  `eggPremiumMultiplierFor` twice.
- If the pair fixture is meant as acceptance evidence, move it behind the
  published reference/lens runner so a committed artifact, not a unit test,
  carries its result.
