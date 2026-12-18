# Findings and fixes

Severity-ranked findings for the honey-grade / buyer-band lens. Every finding cites a file/symbol
pair and its live-caller chain; no `--seed 1` dispatcher probe was run (operator compute
constraint), so no finding rests on a probe alone. One fixed-input helper probe was run and is
quoted where it applies.

Legend: **H** = blocks the lens' central claim (a band or grade does not really price/cap),
**M** = materially misleads an agent or duplicates an authority, **L** = readout/naming drift.

---

## H-1. Buyer-band capacity is per call, not cumulative

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  1114–1153 sets `channelCapacityLb` 2,000/500/100 by band and rejects only when
  `saleableLb < quantity`. No branch writes a sold counter to `FarmState`; the only per-call costs are
  `markets.ts` 1095–1134 (spot friction) and 1499–1518 (`recordSaleReputation`).
- **Live-caller chain:** `markets.ts#sell_product` (909–1135) → `sellLivestockProduct` → `buyerChannelGate`
  (`apiary-quality.ts` 1015–1045). The gate has exactly one caller, the sale.
- **Why it matters:** an agent can split any lot into band-sized calls. The "capacity" only limits one
  call, so standing cannot actually ration the channel.
- **Fix:** persist `honeyChannelSold: Record<channelKey, number>` plus `honeyChannelSoldDay/YearIndex`
  on `ExtendedSystemsState`, keyed like `directSalesCounterKey` (`market-channels.ts` 933–960,
  1107–1112); compute `saleableLb = max(0, bandCap − sold)`; publish `remainingLb` in the gate and in
  `ApiaryObservation`. Owner: `registry-livestock-sales.ts` + `state/advanced-systems-state.ts` +
  `invariants-advanced-systems.ts`.

## H-2. The `preferred` band is unreachable in a 365-day run

- **Evidence:** `apiary-quality.ts#buyerStanding` 567–586 needs score ≥ 85 for `preferred`, with
  `yearsTrading` contributing `min(20, years*4)`. The live derived writer passes
  `yearsTrading = state.clock.yearIndex + 1` (`specialty-contracts.ts#derivedApiaryBuyerStanding`
  152), and every other live caller passes a persisted value that originates there (harvest
  `registry-apiary-harvest.ts` 312–319; standing readout `registry-livestock-bees-actions.ts`
  1636–1650). In year one the maximum is `50 + 20 + 4 = 74`.
- **Probe (fixed input):** `buyerStanding({1 delivered, 0 missed, 0 residue, yearsTrading: 1})` →
  `{score: 74, band: 'reliable', premiumPct: 2}`; the same counters with `yearsTrading: 9` →
  `{score: 90, band: 'preferred', premiumPct: 6}`.
- **Why it matters:** the 6% premium and 2,000 lb cap are dead content in-season; the band ladder tops
  out at `reliable`. Production also caps near 950 lb/year for 30 colonies, so 2,000 lb cannot bind.
- **Fix:** derive `yearsTrading` from settled apiary seasons/contracts (e.g. `yearIndex + 1 +
  settledContracts`) or lower the preferred threshold to a reachable value; add a band-reachability
  assertion to `validity`. Owner: `apiary-quality.ts` + `specialty-contracts.ts`.

## H-3. `BuyerStanding.premiumPct` is a persisted shadow authority with no settlement reader

- **Evidence:** defined at `apiary-quality.ts` 503–508 and computed at 587–591; persisted as optional
  `ApiaryBuyerStandingState.premiumPct` (`specialty-contracts.ts` 121–133) by
  `withDerivedApiaryStanding` (171–180, live caller `bees.ts` 1905–1909). Its only readers are the
  `manage_bees action=standing` readout (`registry-livestock-bees-actions.ts` 1650–1666) and the
  no-prior branch of `get_apiary_quality` (`foundation.ts` 818–844). The honey sale ignores it and
  uses `buyerStandingPremiumPct(authoritativeBand)` (`registry-livestock-sales.ts` 1120–1121).
  `invariants-livestock.ts#assertApiaryDepth` (674–696) validates band but never `premiumPct`, and
  `inspectionFrequency` (same record, 507) has no reader at all.
- **Why it matters:** band and paid premium can disagree whenever a persisted value is stale or
  crafted; the prompt's suspected dead/advisory seam is confirmed.
- **Fix:** delete `premiumPct`/`inspectionFrequency` from the persisted type and derive from
  `BUYER_BAND_PREMIUM_PCT[band]`, or add `premiumPct === BUYER_BAND_PREMIUM_PCT[band]` and
  `band === bandForScore(score)` invariants and make the gate read the field. Owner:
  `specialty-contracts.ts` + `apiary-quality.ts` + `invariants-livestock.ts`.

## H-4. Honey oversupply discount and carryover never settle

- **Evidence:** the only writer of the lot fields, `specialty-contracts.ts#withHoneyOversupplyOnLot`
  (87–105), has no caller (re-exported at `bees.ts` 552 only). `bees.ts#resolveHoneyOversupply`
  (498–540) is consumed only by the upkeep readout (`registry-apiary-upkeep.ts` 294–325). The sole
  consumer of the stamped fields, `markets-specialty.ts` 1381–1406, only sees lots that carry them,
  and no honey specialty programme exists (`catalog/data/markets` has no honey). `sellLivestockProduct`
  never reads `honeyOversupplyDiscountCents`.
- **Why it matters:** `lat.md/livestock.md` line 51 claims bumper honey is discounted and carried at
  a weekly cost; in practice nothing is.
- **Fix:** stamp oversupply terms when a honey lot is minted (`registry-apiary-harvest.ts` 375–390)
  and subtract the discount in `sellLivestockProduct`; or remove the mechanic from docs and the
  upkeep readout. Owner: `registry-apiary-harvest.ts` + `registry-livestock-sales.ts` + `bees.ts`.

## M-5. Observation misstates what the honey sale will pay

- **Evidence:**
  - `observe-views.ts` 1706–1744 grades/premiums only `state.apiary[0]`; the sale uses the worst of
    every colony (`registry-livestock-sales.ts` 1088–1113, 649–676).
  - `observe-views.ts` 4372–4409 and `foundation.ts` 839–898 publish no band cap and no band premium.
  - `observe-views.ts` 1261–1335 puts honey on the crop saleable board: `basePriceCentsPerUnit` is 0
    (no `state.market` honey quote), `netQuoteCentsPerUnit` floors to 1 cent, and
    `buyerStandingMultiplier` is the elevator's.
  - `observe.ts` 209–213, 357–360 reads `ApiarySeams.grade`, which `ApiaryState` does not define
    (`bees.ts` 283 has `honeyGrade`), so the row is always null.
- **Why it matters:** an agent sees an optimistic lead-hive grade, a 1 cent honey quote and no caps.
- **Fix:** project per-colony `honeyGrade`, `band`, `premiumPct`, `channelCapLb` and
  `enablingTool: sell_product` from the same helpers the sale uses; delete the `grade` read; exclude
  livestock products from the crop board or give them a real livestock quote. Owner:
  `observe-views.ts` + `observe.ts` + `foundation.ts`.

## M-6. Duplicated grade and band tables

- **Evidence:**
  - Grade multipliers: `apiary-quality.ts` 205–210, `grade-discounts.ts` 28–46 (via
    `market-sale-paths.ts` 729–737), `scoring.ts` 418–424.
  - Band ladder 85/60/30: `apiary-quality.ts` 579–586, `registry-livestock-bees-actions.ts` 724–731,
    rank order in `registry-livestock-sales.ts` 1106–1111 and `bees.ts` 2183–2193.
  - The sale result `honeyGradeMultiplier` (`registry-livestock-sales.ts` 1550–1552) is not the
    multiplier used for `productGrade` (673–676).
- **Fix:** one exported `HONEY_GRADE_MULTIPLIERS` derived from `GRADE_DISCOUNTS`; one
  `apiaryBandForScore` + `APIARY_BAND_RANK`; report the priced grade/multiplier. Owner:
  `apiary-quality.ts` + `scoring.ts` + `registry-livestock-sales.ts`.

## M-7. `sell_product` is hidden on an apiary-only farm

- **Evidence:** `tools/registry.ts#availableToolsForState` 1041–1077 gates `sell_product` on
  `hasDomain(state,'livestock')` or value-added inventory; `active-domains.ts#activeDomains` 11–18
  reports only `apiary`/`bees` for colonies, never `livestock`.
- **Why it matters:** honey is a livestock product, but a beekeeper with no herd loses the canonical
  honey sale tool (the direct channel remains).
- **Fix:** also admit `sell_product` when `hasDomain(state,'apiary')`, or move livestock-product sale
  out of `LIVESTOCK_ONLY_TOOLS`. Owner: `tools/registry.ts` + `active-domains.ts`.

## M-8. Dead apiary sale verbs and a silently ignored sale flag

- **Evidence:** `apiary.ts#invokeApiaryTool` 28–37 runs `honeyTradeBlocked` for
  `sell_honey|sell|trade`, but `registry-livestock-bees.ts#manageBeesCore` 273–274 has no handler and
  returns `VALIDATION_ERROR`. `harvest` with `sell: true` reaches `harvestApiaryHoney`, which never
  reads `sell` and does not list it in `ignoredCallerArgs` (`registry-apiary-harvest.ts` 62–66,
  241–251).
- **Fix:** route those verbs to harvest+sale or delete them; implement `sell` or echo it as ignored.
  Owner: `apiary.ts` + `registry-apiary-harvest.ts`.

## M-9. One bad lot/hive prices every honey lot; no lot selection

- **Evidence:** `registry-livestock-sales.ts` 616–618 gathers all matching lots;
  `settledLotGrade = worstGrade(...)` over all of them (653–670), then `productGrade` includes the
  whole-apiary grade (673–676). Consumption then walks `state.inventory` in order (1301–1329), so a
  good lot can be sold at a bad lot's grade. `lotId` is not honoured (echoed via
  `ignoredLotOutletArgs`, 487–515).
- **Fix:** settle each consumed lot at its own stamped grade, or accept `lotId` and price only that
  lot. Owner: `registry-livestock-sales.ts`.

## M-10. Honey sales move `processor` reputation, not the band that priced them

- **Evidence:** `registry-livestock-sales.ts` 1499–1518 calls
  `recordSaleReputation(state, 'processor', revenueCents)`; the price came from
  `derivedApiaryBuyerStanding` (`specialty-contracts.ts` 136–168), a separate apiary-local score fed
  only by pollination contracts and residue violations.
- **Why it matters:** repeated reliable honey sales can never raise the band or cap.
- **Fix:** record honey sales against a honey-buyer standing key that the band derivation reads.
  Owner: `registry-livestock-sales.ts` + `specialty-contracts.ts`.

## L-11. Smaller readout/settlement inconsistencies

- **Empty-band default:** when no colony has a persisted band, the premium is forced to 0 even for an
  authoritative `reliable` band (`registry-livestock-sales.ts` 1120–1121).
- **Doc/code cap drift:** `lat.md/enterprise-economics.md` line 25 says all non-suspended bands clear 500 lb;
  code uses 100/500/2,000 (`registry-livestock-sales.ts` 1114–1119).
- **Storage readout cap:** `honeyStorageEconomics` assumes 500 lb (`registry-apiary-upkeep.ts`
  317–323).
- **Pickup unit:** honey pickup is `unit: 'head'` with pounds (`livestock-processing.ts` 510–520;
  `registry-livestock-sales.ts` 1438–1455).
- **Auction channel:** no price/fee difference from spot (`registry-livestock-sales.ts` 566–605,
  1614).
- **Purity defaults:** 90 in `honeyGrade` (`apiary-quality.ts` 183) vs 92 in
  `honeyGradeFromHiveState` (750).
- **Harvest day stamp:** all colonies are stamped as harvested, including rented and dead ones
  (`registry-apiary-harvest.ts` 297–304), and the once-per-day gate reads any stamp (76–81).

---

## What held up

- Grade is persisted on the apiary entry and stamped on the harvested lot, and it changes the
  settled quote (`registry-apiary-harvest.ts` 275–289, 377–390; `registry-livestock-sales.ts`
  649–676; `market-sale-paths.ts` 476–718).
- Suspended standing blocks, bands scale premium and cap, caller prices are rejected, and honey
  withdrawal/residue holds gate every outlet (`apiary-quality.ts` 1015–1045;
  `registry-livestock-sales.ts` 518–550; `food-safety.ts#apiarySaleBlocked` 1024–1046).
- Harvest extraction/storage capacity binds and is upgradeable for a price (`registry-apiary-harvest.ts`
  143–193; `registry-apiary-upkeep.ts` 365–414).
- Honey grade is a signed NAV bucket (`scoring.ts` 415–424, 662–668).
- The cash/receivable, inventory and standing postings are balanced and once-keyed
  (`registry-livestock-sales.ts` 1487–1518; `market-system.ts` 1136–1173).
