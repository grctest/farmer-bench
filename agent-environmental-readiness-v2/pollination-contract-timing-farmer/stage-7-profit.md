# Stage 7 — Profit

**Prompt requirement:** does a fixed-seed 365-day year reward timing contracts to bloom and punish misaligned rentals, or is settlement insensitive?

## What works

- Settlement is fee-sensitive: full delivery pays `feeCentsPerHive × fulfilled × feeFactor` (≈7,750¢ × hives at full factors), misalignment pays 25% of that, and `feeFactor` additionally prices forage/coordination (`src/farmbench/engine/bees.ts:1317-1346`). Cash and NAV update on settlement (`:1389-1407,1477-1483`).
- Right-sizing hive count matters because `maxHives` is the number of live, unreserved colonies (`registry-apiary-contracts.ts:68-74`), so overwintered colony strength also caps pollination revenue.
- Buyer standing can be damaged by missed contracts (`specialty-contracts.ts:106-131`), linking timing to later honey prices.

## What is broken / missing for an AI agent

- **No fixed-seed timing experiment exists.** The reference-year artifact `docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios and none for pollination, honey, winter loss or mites; seeds 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents from a crop-and-layer script with no apiary. `apiary_season_loop` is inspect-only (`runner/lifecycle-drivers.ts:765-772`).
- There is no `aligned vs misaligned` counterfactual; `tests/unit/w1-honey-pollination.test.ts` proves a settled contract pays more when flowering, but it hand-builds contracts and does not exercise the tool offer→accept→settle path over a seeded year.
- Because of the year-index mismatch (stage 2), a seed-1 agent following the most natural tool sequence (watch offers → accept a "crop in bloom" offer → keep colonies alive) will typically collect booking fees, so the published economics would not reward the intended skill.
- README profit figures disagree with the artifact (`README.md:3` vs baseline); doc drift.

## How to fix

1. Fix offer year tagging, then add a `pollination_timing` lifecycle driver plus paired aligned/misaligned counterfactual on seed 1 asserting higher settlement cash and higher terminal NAV in the aligned arm.
2. Add a reference-year mechanic scenario `pollination_contract_settlement` with published NAV band.
3. Align README profit numbers with the baseline artifact.
