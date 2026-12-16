# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `housing` domain via `src/farmbench/tools/registry/housing.ts#housingToolEntries`; housing kinds in `src/farmbench/engine/housing.ts#HOUSING_KINDS` | source-verified | pass |
| Reachable | Capacity gate `src/farmbench/engine/housing.ts#checkHousingCapacity` returns `HOUSING_FULL` when assigned + incoming exceed `capacityHead` | source-verified | pass |
| Executed | `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` is consumed by housing/ration/grazing paths | source-verified | pass |
| Effective | Free-range row pays `feedMultiplier 1.08`, `eggPremiumMultiplier 1.12`, 20 welfare points and `FOX_RAID_TAKE_SHARE` predation; confinement pays 2c/head/day and 12 welfare points | source-verified (table values); settlement not re-probed | partial |
| Observable | `src/farmbench/engine/housing.ts#herdHousingSeams` reconciles shelter, ration heating and fox exposure; `get_housing_guide` exposes rows | source-verified | pass |
| Settled | Housing cost and welfare feed the Night tick through the livestock system | not re-probed | unproven |
| Repeatable | Same gate on every assignment | source-verified | pass |

**Trace.** `assign_housing`/`move_herd` -> `checkHousingCapacity` -> `HOUSING_GUIDE_MATRIX` row -> livestock Night tick (welfare, predation) -> observation `herdHousingSeams`.

**Findings.** L-F2 (style: first-read daily-output row is catalogue-derived, `src/farmbench/engine/livestock-tick.ts:1607` reads `daily_product_units_per_head`) remains a medium observability caveat; the premium itself is a real table value, not a notice-only label. Bedding staleness is priced in `src/farmbench/engine/livestock-husbandry.ts` (`BEDDING_DRY_DAYS = 7`) and in `src/farmbench/engine/care.ts#careStatus`, so stale bedding is not merely a notice.

**Verdict.** Partial: best/worst housing is modelled and priced, but full settlement was not re-probed.
