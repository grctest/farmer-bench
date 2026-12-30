# 05 — Range premium: `RANGE_EGG_PREMIUM_PCT` callers

Docs: `lat.md/community-welfare.md#Housing and pasture` (free-range 1.12× egg premium).
Source: `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT` (line 135), `#runHousingPairFixture` (line 937), `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor` (line 299), `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` (line 318).

## Finding: the published constant is not on any live sale path

`RANGE_EGG_PREMIUM_PCT` is defined as `eggPremiumMultiplierFor('freerange') - 1` (= 0.1200000000000001 in the seed-1 probe).

Live-caller trace (source + grep, non-test):
- `src/farmbench/engine/grazing.ts:1055` — inside `runHousingPairFixture` (`eggBase * (1 + RANGE_EGG_PREMIUM_PCT)`).
- `runHousingPairFixture` (`grazing.ts:937`) is called only from `tests/unit/engine/housing-grazing.test.ts` (lines 325, 378) — **no production/tool caller**.
- `tests/unit/wire-canonical-helpers.test.ts:214` also reads the constant.
- No tool, engine system or settlement path references `RANGE_EGG_PREMIUM_PCT` (grep across `src/`).

So `RANGE_EGG_PREMIUM_PCT` is a **test-fixture-only published constant**. An uncalled premium is a defect per the prompt's own criterion.

## The live premium is a different seam (and it does work)

The live range egg premium is `eggHousingPremiumMultiplier` → `eggPremiumMultiplierFor('freerange')` → 1.12 at `sellLivestockProduct` (line 1352). The seed-1 range leg paid `eggHousingPremium: 1.12` (2,273 c for 72 eggs) against `1` for confinement (2,165 c for 78 eggs). So the 12 % range premium **does reach cash** — but through a different symbol than the one the doc names, and the two can drift.

The same file also carries `RANGE_FEED_UPLIFT = 0.1` (used only in the same fixture) and `RANGE_HEALTH_BONUS = 0.25` (live in `livestock-tick.ts:1307`). The matrix's `feedMultiplier` (1.08) is also unused in the live tick, so the fixture's 1.10 is itself misaligned with the published 1.08.

## What works

- Free-range does pay a 12 % egg-price premium in settlement (source + runtime, see 04).
- `eggPremiumMultiplierFor('freerange')` returns 1.12, and the `get_herd_guide` tool advertises the same row.
- `RANGE_HEALTH_BONUS` is live in the tick (`livestock-tick.ts:1307`).

## Fixes

1. Delete the duplicate `RANGE_EGG_PREMIUM_PCT` constant (and let the fixture derive from `eggPremiumMultiplierFor('freerange')` directly), or make it the authority used by `eggHousingPremiumMultiplier`; then update the fixture to call the same seam. A published constant with no live caller should not exist.
2. Align the fixture's feed uplift (`RANGE_FEED_UPLIFT = 0.1`) with the published matrix `feedMultiplier = 1.08` (0.08) or make the matrix value live (see 04).
3. Keep `lat.md/community-welfare.md` naming the symbol that actually pays (`eggHousingPremiumMultiplier`), not `RANGE_EGG_PREMIUM_PCT`.
