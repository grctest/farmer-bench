# Stage 5 — Range premium

The `RANGE_EGG_PREMIUM_PCT` constant promises a 20% free-range egg price bump. In source it is a **fixture-only number**: its single caller is a hypothetical range-vs-confined comparison that no runtime system invokes. No cash, receivable, NAV or buyer-standing effect reaches a real farm from this premium.

## What works

- `RANGE_EGG_PREMIUM_PCT = 0.2` is defined with its own provenance note in `src/farmbench/engine/grazing.ts:98-99`, and is applied to a `eggBaseCentsPerDozen` anchor inside `runHousingPairFixture` at `:907-916` to make the fixture's range leg earn more per dozen than the confined leg.
- The fixture models the surrounding economics deterministically — fox-raid deaths (`:849-859`), confined outbreak mortality (`:860-866`), ration uplift and feed index (`:825-833,867-878`) — and returns `diverged` plus `combinedNavContributionCents` (`:927-936`), so the *idea* of a range egg premium is internally coherent and unit-tested (`tests/unit/engine/housing-grazing.test.ts:313,366`).
- A real, smaller range benefit does exist through welfare (stage 4) and the livestock tick's event gates for fox raids, disease and drought (`src/farmbench/engine/livestock.ts:329-338`), so an agent is not rewarded zero for choosing range.

## What is broken or missing for an AI agent

- **No production caller for the premium.** Grep across `src/` finds `RANGE_EGG_PREMIUM_PCT` at exactly two sites: its declaration (`src/farmbench/engine/grazing.ts:99`) and the fixture use (`:914`). The enclosing function `runHousingPairFixture` (`:796-937`) has callers only in `tests/unit/engine/housing-grazing.test.ts:28,313,366,524`; no dispatcher route, engine system, tool handler or scripted driver invokes it. [[lat.md/livestock-systems#Housing and grazing]]
- **The fixture is not state.** Its legs use hardcoded herd ids `'H-RANGE-60'` / `'H-HOUSE-60'` (`:907-926`) and a default `eggBaseCentsPerDozen` of 320 (`:826`); the returned `eggRevenueCents` / `navContributionCents` (`:881,885-904`) are computed from thin air and never written to `state.inventory`, `state.ledger` or `state.finance`. A 20% "premium" that exists only in a returned object is advisory, not settlement.
- **The price term on the live path is different and smaller.** `sellLivestockProduct` multiplies eggs by `shellQualityMultiplier` and `welfareMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:246-254,551-557`); there is no `RANGE_EGG_PREMIUM_PCT` import there. An agent reading the 0.2 constant in source or guide cannot realise it.
- The fixture's `eggGrade` string `'free-range grade A (premium)'` (`:915`) is likewise synthetic — no tool writes such a grade to an egg lot (stage 3).

## How to fix

- Delete `runHousingPairFixture` from production source and move it (with `RANGE_EGG_PREMIUM_PCT`) into a test fixture module so the published constant cannot be mistaken for a settlement input; or, if the 20% premium is intended, apply it in `sellLivestockProduct` at `:551-557` for egg lots from range herds, with the same `counterpartyScore`/residue gates as the rest of the price.
- If wired, echo `rangeEggPremiumApplied` in the sale result data (`registry-livestock-sales.ts:687-726`) and include it in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:259-260`) so the agent can observe the premium before and after selling.
- Add a seeded integration test comparing cash from a range flock and a confined flock with identical shell quality; assert the difference equals the published premium, not the welfare-only delta.

## Evidence

`src/farmbench/engine/grazing.ts:98-99,796-937` (fixture definition, `:907-926` hardcoded legs, `:881,885-904` synthetic revenue/NAV); `tests/unit/engine/housing-grazing.test.ts:28,313,366,524` (only callers); `src/farmbench/tools/livestock/registry-livestock-sales.ts:246-254,551-557` (live price terms, no range import); `src/farmbench/engine/livestock.ts:329-338`; `src/farmbench/engine/livestock-tick.ts:329-338`. Source-verified caller traces; no seeded price probe was run (F-07). [[lat.md/community-welfare#Housing and pasture]]
