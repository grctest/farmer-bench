# Stage 6 — Sale and profit

The final test is whether honey lots become cash through the public tool surface and whether a honey-only farm can show a profit after all costs.

## Intended behavior (lat.md)

- `lat.md/marketing-channels.md#Direct channels` and `lat.md/events-markets.md#Markets and prices` describe buyer channels and spot settlement; `lat.md/enterprise-economics.md#Chains and sale paths` says grade-adjusted sale paths price differentiated lots.
- `lat.md/tool-catalog.md#Markets and logistics` says `sell_product` is livestock-only; `honey_extracted` is a livestock product (500¢/lb anchor).
- `lat.md/scoring.md#NAV and outcomes` defines profit as terminal NAV minus opening NAV.

## What works now

- **Honey settles to cash.** `sell_product` (`src/farmbench/tools/registry/markets.ts:935`, handler `src/farmbench/tools/livestock/registry-livestock-sales.ts:103-591`) accepts `honey_extracted` lots, supports `spot`/`auction` channels (`:130-166`), applies the buyer-channel gate (`:367-425`), posts `cash`/`inventory`/`livestock_sales` (`:511-539`) and recomputes `finance.cashCents` from the ledger (`:540-553`). Seed-1 probe sold a 100 lb lot at day 241 morning.
- **Grade premiums now reach cash (v1 HF-9 FIXED).** `honeyQualityMultiplier()` derives a multiplier from persisted `honeyGrade` via `gradeMultiplier` (`registry-livestock-sales.ts:87-100`; `src/farmbench/engine/market-sale-paths.ts:179-201`, `GRADE_MULTIPLIERS` A=1, B=0.9, C=0.72, processing=0.4), and `productQualityMultiplier` multiplies revenue at `:182-202,464-471`. Verified seed 1: grade A lot → `revenueCents:50,000`, `honeyGradeMultiplier:1`; grade processing lot → `revenueCents:20,000`, `honeyGradeMultiplier:0.4`. Caller price arguments are rejected (`:75-123`).
- **Channel standing is enforced at sale.** `buyerChannelGate` (`apiary-quality.ts:527-556`) blocks suspended sellers and caps volume by band: preferred 2,000 lb, reliable 500 lb, watch 100 lb (`registry-livestock-sales.ts:379-399`).
- **The `channel` schema gap is FIXED (v1 HF-12).** The exported `sell_product` schema now contains `channel` (verified), so the `auction` branch is reachable from a native tool caller; it is gated to the nectar season (`registry-livestock-sales.ts:139-165`).
- **Food-safety hooks are correct for honey.** `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts:14-24`) excludes honey, so no herd-withdrawal test blocks it; residues are handled upstream by treatment condemnation and the processing grade.
- **Invariants hold through the season.** Two full 365-day seed-1 apiary runs completed with no `assertStateInvariants` failure; the only v1 crash (duplicate notice ids) is fixed.

## What is broken or missing now

1. **Oversupply/carryover economics are still advisory (HF-9b).** Discounts and weekly carryover cost are reported by `manage_bees storage` but never posted; sale cash reflects grade and buyer band only (`registry-livestock-sales.ts:464-471`).
2. **Buyer standing is still self-reported and disconnected from contracts (HF-10).** `manageBeesStanding` (`registry-livestock-bees-actions.ts:1241-1303`) accepts arbitrary counters, so an agent can reach `preferred` (2,000 lb cap, +6%) by passing large `deliveredContracts`; settlement never updates it (`bees.ts:792-797`).
3. **No apiary sale/price alert or observation lever (HF-5/HF-14).** `get_observation` has no apiary slice, and the 4-item opportunity cap means the `bees` lever is never shown; there is no "honey ready / buyer suspended / storage full" alert.
4. **Profit is still negative (HF-15).** Measured seed-1 results (no pollination contract, four hives, harvest at day 240, spot sale day 241):

   | Run | Honey sale | Grade | Extraction labour | Cash at close | Opening → terminal NAV |
   |---|---|---|---|---|---|
   | 4 hives, grade A | 100 lb = 50,000¢ | A (×1) | 5,400¢ (3 worker-hours @ 1,800¢) | 4,550,167¢ | 27,486,000¢ → 22,082,809¢ (**−5,403,191¢**) |
   | 4 hives, processing | 100 lb = 20,000¢ | processing (×0.4) | 5,400¢ | 4,520,242¢ | 27,486,000¢ → 22,052,884¢ (**−5,433,116¢**) |

   Grade now moves cash by the expected 30,000¢, but both runs lose ≈ −5.4M¢ NAV. This is dominated by farm-wide overhead (household draw, rent, debt/interest, machinery and land valuation) that a bees-only enterprise cannot cover. It matches the repo-wide calibration gap (`agent-readiness/implementation-status.md:180-183`) and the root `README.md:3-7` warning that the shipped driver is not reliably profitable. **An apiary-only farm has no profit floor today.**
5. **Yield remains below the published calibration band (HF-4).** A healthy seed-1 hive yielded ~25 lb; `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` is 55–75 lb (`calibrated-livestock.ts:273`). The calibrated constant is re-exported but not consumed.

## Exact fixes

- Post oversupply discount and carryover cost at sale (`registry-livestock-sales.ts:464-539`) using `resolveHoneyOversupply`; persist grade on the honey lot (`registry-apiary-harvest.ts:234-243`) so its book value matches realised cash.
- Derive `buyerStanding` from settled `apiaryContracts` and residue history; make `manage_bees standing` read-only (`registry-livestock-bees-actions.ts:1241-1303`).
- Add an apiary NAV/enterprise report (`get_apiary_status` or a `bees` profit lever that survives the observation cap) showing hive asset value, unsold honey and feed/treatment/labour-to-date.
- Wire `CALIBRATED_APIARY` surplus-honey bands into `createApiarySystem` (or recalibrate `daily_nectar_flow_kg`/`forageIndex`) before treating the apiary as a viable scoring strategy; a defensible profitability floor needs external agronomic/economic data (`implementation-status.md:180-183`), not an arbitrary constant.
