# Stage 2 - Acquisition

Question: can the agent buy `dairy_cow`/`beef_cow_calf`/`feedlot`, order feed/additives,
schedule/test/budget forage, assign pasture and respect housing capacity with state-derived
purchase age, starter reserves, delivery and cash?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Buy cattle | `buy_livestock` | speciesId, head, housing/housingId, facilityId | `src/farmbench/tools/livestock/livestock.ts:106-115`; `registry-livestock-sales.ts:1854-2090` |
| Species caps | 40 dairy, 40 beef, 60 feedlot | `HERD_CAPACITY_CAPS` | `registry-livestock-sales.ts:1675-1690`; `src/farmbench/engine/livestock-constants.ts:56-65` |
| Minimum | 6 dairy / 6 beef / feedlot 1 | `HERD_MIN_CAPACITY_CAPS` | `registry-livestock-sales.ts:1692-1697` |
| Purchase price | 200,000c/head dairy | catalog `purchase_price_cents_per_head` | `catalog/data/animals/animals.json:115-131` |
| Starter reserves | 3 days feed + water | `PURCHASE_STARTER_RESERVE_DAYS` | `registry-livestock-sales.ts:1700`, `:2040-2090`, `:2240-2270` |
| Purchase age | feedlot wean/weight; dairy minimal | `ageFromWeightDays`, `SPECIES_GROWTH_CURVES` | `registry-livestock-sales.ts:1992-2030` |
| Caller age flags | ignored/echoed | `ignoredPurchaseArgs` | `registry-livestock-sales.ts:1950-1965` |
| Lactation seed | bounded 0-305, caller-validated | `purchaseLactationDay` | `src/farmbench/engine/dairy-operations.ts:303-319` |
| Replacement | `replacesHerdId` carries stamps | replacement path | `registry-livestock-sales.ts:2098-2160` |
| Feed ordering | `order_input` | inputs registry | `src/farmbench/tools/registry/inputs.ts:158` |
| Forage | `manage_forage` schedule/test/budget/status | forage work-order registry | `src/farmbench/tools/registry-work-order-forage.ts:38` |
| Pasture | `manage_pasture assign/status` | pasture registry | `src/farmbench/tools/registry/field-work.ts:1506` |

## What works

- Cattle purchase enforces species caps (40 head for dairy and beef, 60 feedlot), minimum batch (6 for dairy/beef), cash, and starter feed/water reserves; the ledger posts livestock + inventory + cash in balance.
- Purchase age is catalog/curve-derived; caller age flags are ignored and echoed. Feedlot age comes from the weaned weight, never a caller flag.
- A dairy purchase can carry a validated lactation day only when it explicitly claims to be lactating; otherwise it starts at day 0.
- Housing capacity is checked against the optional structure; replacement herds carry their health/withdrawal stamps.
- Forage, pasture and input ordering each have their own tool surfaces.

## What is broken or missing

- **Starter water is not charged** (feed is): `starterWaterL` is written to the herd but excluded from `totalCostCents` (`registry-livestock-sales.ts:2040-2062`).
- **One herd per species**: buying more cattle merges into the existing herd, so the 40-head cap is farm-wide per species and the agent cannot run separate pens with different facilities.
- **Dairy purchase age is not stamped** (no catalog age and no curve for dairy), so `daysSinceBirth` is undefined; breeding readiness falls back to the species minimum (`registry-livestock-husbandry.ts:323`). This is silently permissive.
- **Forage/pasture handlers were only verified as registered**, not traced into work orders.

## Verdict for this stage

Partially functional: the purchase path is real and capped; starter-water pricing and the merged-herd design are the notable seams.

## Fixes

1. Charge the starter water or document it as free.
2. Return merge information (herd id, before/after head) from `buy_livestock`.
3. Stamp a documented dairy purchase age (e.g. first-lactation base) so breeding readiness is not a fallback.

## Regression scenarios

- Positive: buying 10 dairy cows costs `10 x 200,000c + starter feed`, returns one herd with reserves, and posts a balanced ledger entry.
- Negative: a 5-head dairy purchase is refused (`BATCH_BELOW_MINIMUM`); a forged `ageDays` is echoed and ignored.
