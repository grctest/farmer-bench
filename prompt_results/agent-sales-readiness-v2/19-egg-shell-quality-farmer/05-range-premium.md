# Stage 5 - Range premium: is `RANGE_EGG_PREMIUM_PCT` applied to eggs sold?

## What the loop needs

The published range premium should reach the cash for eggs actually sold from a range flock.

## Source trace

`src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` (line 122) is `eggPremiumMultiplierFor('freerange') - 1` = 0.12. Its only caller is `runHousingPairFixture` (`grazing.ts:892-1030`, read at line 1010), a comparison fixture used by `tests/unit/engine/housing-grazing.test.ts:313,366`.

The production premium is a separate path: `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:310-324`) -> `eggPremiumMultiplierFor('freerange')` -> `settlementStageMultiplier` (1242) -> cash.

## What works

The premium is genuinely paid to range flocks at sale; it is not paper-only.

## What is broken or missing

- `RANGE_EGG_PREMIUM_PCT` itself is test-fixture-only (F-19-03): it is a duplicate derivation of the matrix value, so the fixture could pass while the live path drifts if someone edits the matrix or the constant independently.
- The live premium is first-lot-based (F-19-02, Stage 4).

## Fix

Delete the constant and have the fixture call `eggPremiumMultiplierFor('freerange')` directly; fix the aggregation in `eggHousingPremiumMultiplier`.
