# Findings and fixes — flower-cull-compost farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No flower-cull grade anywhere: cull lots take the 5% default and can settle cash. | 2, 3, 7, 8 |
| F-02 | **Critical** | `florist_cull` is absent from `UNSOUND_LOT_GRADES`, so cull lots can be donated for standing. | 1, 2, 6 |
| F-03 | High | `gradeMultiplier` is neutral (0.95) for an unknown cull grade on product-style paths. | 3 |
| F-04 | High | `contain_spill` silently reprices unknown duty names as `spill_cleanup`. | 5 |
| F-05 | High | `expiredProductApplied` has zero production callers; waste standing hit is notice-only. | 5 |
| F-06 | Medium | `resolveDonationLot` product fallback can resolve the wrong lot in a mixed inventory. | 6 |
| F-07 | Medium | `buildCompostPile` accepts only stored manure feedstock, not a cull lot. | 4, 7 |
| F-08 | Medium | No flower-cull product, waste duty or compost feedstock catalog record. | 1, 4, 7 |
| F-09 | Medium | Observation exposes no cull count, flower feedstock view or flower duty. | 1 |
| F-10 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-11 | Medium | Root README profit prose drifts from the committed artifact. | 8 |

## F-01 — Critical — cull grade defaults to a payable 5% haircut

- **Evidence:** `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:19-56`) contains grain, carcass, honey-adjacent and fresh-market `immature`/`chilled`/`rotted` grades but no flower-cull grade. `gradeDiscountRate` returns `DEFAULT_GRADE_DISCOUNT = 0.05` (`grade-discounts.ts:64`, forwarded at `market-sale-paths.ts:55,58-60`). `qualityAdjustedPriceCents` (`:76-84`) therefore returns 95% of base. `settledLotPriceCents` only returns zero when that value is ≤0 (`:139-147`), which never happens for a positive base. No sale tool checks a cull grade before quoting (`markets.ts:598-660`, `market-channels.ts:733-776`).
- **Effect:** a cull flower lot settles at 95% of the sound price — cash minted from trash, the precise failure this lens forbids.
- **Fix:** add `florist_cull: 1` to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) plus a `CULL_LOT_UNSELLABLE` gate in `sell_spot`/`sell_direct` that names the lot and the enabling compost tool. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-02 — Critical — donation laundering path open

- **Evidence:** `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) = {unsound, spoiled, rotten, unsafe, rejected, condemned, contaminated}; no cull grade. `lotConsumptionBlock` lowercases the lot grade and tests membership at `:457`; the food-bank handler calls the same gate at `community.ts:354`. `deriveDonationTransferId` (`community.ts:253-259`) makes the transfer replay-safe, and `donationStandingPoints` are accrued (`community.ts:283`), with NAV neutralization only in `scoring.ts:408-418`.
- **Effect:** an unsound cull flower lot passes the soundness check and earns neighbour standing through donation.
- **Fix:** add `florist_cull` to `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) and add a cull-specific standing exclusion at the donation handler. [[lat.md/community-welfare#Community standing#Food-bank donation outlet]]

## F-03 — High — neutral product multiplier for cull grades

- **Evidence:** `GRADE_MULTIPLIERS` is derived from `GRADE_DISCOUNTS` (`market-sale-paths.ts:223-231`), and `gradeMultiplier` returns `max(0.25, min(1.5, GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade)))` (`:234-238`). An unknown `florist_cull` yields 0.95.
- **Effect:** product-style outlets (livestock/finished goods) would price a cull lot near full value even if the spot outlet were gated.
- **Fix:** make `gradeMultiplier` return 0 for grades in `UNSOUND_LOT_GRADES`, importing the set from `food-safety.ts`. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-04 — High — unknown duty silently repriced

- **Evidence:** `contain_spill` maps only `chemical_disposal`, `used_oil`, `tyres_batteries`, `plastic_twine` and falls back to `'spill_cleanup'` for everything else (`tools/registry/operations.ts:334-337`), then charges `wasteDutyCostCents(dutyKind)` at `:355`; `spill_cleanup` costs 45,000¢ (`waste-system.ts:98`).
- **Effect:** a caller asking for a flower-cull duty is charged a generic spill cost and no flower duty is recorded — a silent fallback and a misleading ledger memo.
- **Fix:** reject unknown `dutyKind` with `UNKNOWN_DUTY` listing valid kinds from `WASTE_DUTY_KINDS` (`waste-system.ts:77-89`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## F-05 — High — waste standing hit and expiry helper are advisory-only

- **Evidence:** `wasteInspectionOutcome` computes `standingHit: wasteStandingHit(missed.length)` (`waste-system.ts:687-725`, helper `:328-333`); the only production caller is `automation.ts:318-365`, which uses `outcome.liabilityCents` for cash (`:328`) but only prints `standing ${outcome.standingHit}` in a notice (`:364-365`). `expiredProductApplied` (`waste-system.ts:268-273`) appears only in public re-exports (`public/engine.ts:490`, `public/engine-operations.ts:242`) — zero production callers.
- **Effect:** unmanaged cull flowers have no standing consequence, and the "expired product applied" compliance check is dead for every product.
- **Fix:** apply the standing hit via `adjustNeighbourStanding` at `automation.ts:318-365`; wire `expiredProductApplied` into a live label/compliance gate or remove it. [[lat.md/environmental-systems#Waste handling]]

## F-06 — Medium — donation lot fallback

- **Evidence:** `resolveDonationLot` (`community.ts:262-268`) returns the first lot matching `productId` when no lot id is given; the donation handler passes caller `productId` and optional `lotId` (`tools/registry/community.ts:1228`).
- **Effect:** with sound and cull lots of the same product, a caller can omit `lotId` and donate whichever lot happens to be first.
- **Fix:** require `lotId` for flower products and resolve by id only.

## F-07 — Medium — compost has no flower feedstock branch

- **Evidence:** `buildCompostPile` (`manure-storage.ts:685-735`) validates only `feedstockKg <= facility.levelKg` (`:699-703`), deducts facility level (`:727-733`) and stamps `feedstockSpeciesId: dominantManureSpecies(state)` (`:719`, helper `:399`). No lot id or product id parameter exists.
- **Effect:** cull stems cannot be composted; the only remaining outlet is the paying sale of F-01.
- **Fix:** add an optional cull-lot source, consume its quantity with `consumeInventoryQuantity` (`storage-logistics.ts`), and carry the source lot id into the windrow record. [[lat.md/environmental-systems#Manure storage and valorization]]

## F-08 — Medium — missing catalog rows

- **Evidence:** keyword sweep finds no `flower|cull|bunch|florist` id in `catalog/data/products/**`, `catalog/data/markets/markets.json:4-115`, `grade-discounts.ts:19-56` or `waste-system.ts:63-89`.
- **Effect:** no product, grade, feedstock or duty record for the persona's core material.
- **Fix:** add a `flower_cull` product record, a compost feedstock profile and a `flower_cull` duty; register provisional values in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`. **Nearest owners:** `manure-storage.ts#buildCompostPile` and `waste-system.ts#WASTE_DUTY_KINDS`. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-09 — Medium — observation gaps

- **Evidence:** `buildSalesObservationSlices` (`observe-views.ts:584-664`) publishes lot grade but no cull count; compost state is surfaced only through `manureAlerts` (`lat.md/environmental-systems.md:25`); `get_waste_status` has no flower duty.
- **Effect:** an agent cannot plan the sound/cull split before acting.
- **Fix:** add `cullCount`, `soundCount`, `acceptedGrades` and disposal-enabling tools to the sales slice. [[lat.md/tool-catalog#Observation and memory]]

## F-10 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host and attach cull-lot cash/inventory before/after.

## F-11 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published season baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## Recommended fix order

1. F-01 + F-02 — cull-grade haircut and unsound-grade membership (stop the cash mint and donation laundering).
2. F-03 — neutral multiplier override for unsound grades.
3. F-07 + F-08 — compost cull feedstock and catalog records.
4. F-05 — make the waste standing hit real; wire or remove `expiredProductApplied`.
5. F-04 — reject unknown duty kinds.
6. F-06 — require explicit lot id for flower donations.
7. F-09 — expose cull counts and disposal tools.
8. F-11 — refresh profit prose; F-10 — re-run probes on Bun.
