# Stage 2 — Housing and siting

Verdict: works. Evidence: source-verified.

Best: coop with range. `housing.ts#eggPremiumMultiplierFor:288` returns 1.12 for freerange and 1 for confinement; the buy path (`registry-livestock-sales.ts:252-253`) and `grazing.ts#RANGE_EGG_PREMIUM_PCT` consume it, so a range-denied flock earns a lower-value egg. Worst: overcrowded or over-cap house — `HERD_HOUSING_CAPS.layer = 1500` (`livestock-constants.ts:51`) is enforced at buy (`HERD_CAPACITY_CAPS:1316`) and consumed by tick/welfare/poultry (`livestock-tick.ts:235,891`, `livestock-welfare.ts:93`, `poultry.ts:288`); a structure's own headroom is checked in `buyLivestock:1486-1504`.

Risk: `predation.ts#predationRisk:364` is live via `advancePredationNight:628` and `predationRiskView:447`; ranging herds carry lower disease risk but face fox raids (`buyLivestock` housing comment:1442-1443). Bedding is a tracked care seam: `care.ts#BEDDING_DRY_DAYS` 7 days with a health penalty (`lat.md/livestock-systems.md#Welfare and husbandry:45`), plus species-chore litter decay (`species-husbandry.ts:549-585`). Holding/availability reach tools through `get_livestock_guide`/`get_herd_status`.
