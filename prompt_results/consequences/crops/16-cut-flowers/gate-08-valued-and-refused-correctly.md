# Gate 8 — Valued and refused correctly

**Gate verdict: Partially functional.** Grade truth is shared through `persistedFlowerSaleGrade` at most outlets and caller labels cannot lift a cull, but three valuation/refusal seams are inconsistent: `sell_direct` ignores `flowerLotHoldingFailed` (F16) and the seeded demand cap (F17), and lot book value is not prorated on a partial settlement (F5).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `settle_florist_demand`, `sell_direct channel=florist_direct|flower_cull`, `sell_spot`, `sell_product`, `donate`/feed/compost/insurance paths if registered, `disposeFlowerLot`. |
| Registration / availability | `diversificationToolEntries:597` (136.6, M/A/E), `marketChannelsToolEntries#sell_direct:466`, spot/elevator tools with `cropSaleRedirectFor` unit-aware redirects. |
| Handler | `settleFloristDemand` (`flower-enterprise.ts:470`), `directSaleEffectiveGrade` (`market-channels.ts:169`), `settledLotPriceCents` (`market-sale-paths.ts:476`), `disposeRefusedLotForForcedSale` (`market-channels.ts:209`), `flowerLotMassPathRefusal` (`flower-enterprise.ts:61`). |
| Engine mutation | Lot removal or relabel, `cash`/`crop_sales`/`losses` postings, `settlements[]` append. |
| Scheduler / Night caller | Sale handlers are dispatcher-owned; Night `advanceFlowerEnterpriseNight` reports the settled amount. |
| Persisted state | `lot.grade`, `lot.storageQuality.flowerQuality`, `storageStructureId`, `settlements[]`, ledger postings. |
| Observation / alert | `flowerEnterpriseObservation.gradeLadder` (haircuts 0/8/22/65 % from `GRADE_DISCOUNTS`), `get_flower_enterprise_budget`, refusal codes with enabling tools. |
| Recovery action | Accepted cull sale or paid disposal. |
| Buyer / disposal gate | accepted grades per markets.json, demand cap, cooler serviceability, mass-path refusal. |
| Ledger / NAV | `settledLotPriceCents` grade haircut then `min(book, quote)` cap; disposal posts `losses`. |
| Evidence | **source-verified**; **committed-artifact** for `lat.md/flowers.md:53-61`, `markets.json:101-130`. |

## Grade → price → cash path

1. **Harvest grade** — `evaluateFlowerQuality` → `flowerHarvestGrade` assigns `florist_a/b/c/cull` at stress 88/72/50 (`flower-quality.ts:76-79`); stored on `lot.grade` and `storageQuality.flowerQuality` (`crop-quality.ts:940-959`, `crop-completion.ts:1600`).
2. **Night decay** — `advanceFlowerQuality` cascades the grade down (never up) and stamps `lot.grade` (`crop-quality.ts:1352`).
3. **Sale-grade authority** — `persistedFlowerSaleGrade` reads `lot.grade` if it is a valid flower grade, else the snapshot, else `cull` (`flower-quality.ts:235-249`). Both `settleFloristDemand` (`flower-enterprise.ts:524`) and `directSaleEffectiveGrade`/`finishedGoodSaleGrade` (`market-channels.ts:148-199`) use it.
4. **Price** — `settledLotPriceCents` applies `GRADE_DISCOUNTS` (0 / 0.08 / 0.22 / 0.65) to the market quote via `qualityAdjustedPriceCents` and caps payable by lot book value (`market-sale-paths.ts:572-575,694-708`). A `cull` lot therefore never earns premium cash; the florist path refuses it outright (`flower-enterprise.ts:535-537`).
5. **Cash** — `settleFloristDemand` posts `cash` debit / `crop_sales` credit once (`flower-enterprise.ts:614-633`); `sell_direct` posts through its own settlement path keyed by channel/crop/day (`market-channels.ts:938-945`).

## Bypass attempts and outcomes

| Attempt | Result | Source |
|---|---|---|
| Relabel cull to `florist_a` at `settle_florist_demand` | Caller grade not read; `persistedFlowerSaleGrade` wins; cull → `QUALITY_REFUSED` | `flower-enterprise.ts:523-537` |
| Relabel cull at `sell_direct channel=florist_direct` | `directSaleEffectiveGrade` returns persisted grade; accepted Grades exclude cull → `UNACCEPTED_GRADE` then paid disposal | `market-channels.ts:169-199,763-795` |
| Split a cull lot and sell halves | Both halves carry the same grade/snapshot; no premium mint; disposal cost per bunch | `flower-enterprise.ts:680-745` |
| Donation / feed / compost / insurance / forced sale of a cull lot | `flowerLotMassPathRefusal` returns `FLOWER_BUNCH_ONLY`; forced-sale branch calls `disposeFlowerLot`, posts `losses`, no cash mint | `flower-enterprise.ts:61-85`, `market-channels.ts:209-245` |
| Second florist settlement same day | `ALREADY_SETTLED` on `${Y}:${crop}:${day}` | `flower-enterprise.ts:496-500` |
| Exceed demand cap in `settle_florist_demand` | `CAPACITY_EXCEEDED` | `:508-510` |
| Supply caller price/headroom/capacity | keys echoed in `ignoredArgs` | `diversification.ts:619-625` |
| Sell above demand cap via `sell_direct channel=florist_direct` | **Succeeds** — only channel `daily_capacity_units` (2,400) applies; no `flowerDemandHeadroom` read anywhere in `market-channels.ts`. **F17 (High)** | `market-channels.ts:938-957`, grep: no headroom caller |
| Sell a lot stamped to a **failed** cooler at premium via `sell_direct` | **Succeeds** at pre-failure grade; only `flowerCoolingGate` (serviceable cooler exists) is checked, not `flowerLotHoldingFailed` on the lot. **F16 (High)** | `market-channels.ts:799-814` vs `flower-enterprise.ts:523-524` |
| Partial florist settlement then hold the remainder | Remainder relabelled `cull` but retains full `valueCents` — NAV double count. **F5 (High)** | `flower-enterprise.ts:583-613` |

## Per-entity verdict (gate 8)

| Entity | Valuation/refusal verdict |
|---|---|
| Crop | Grade derived from state, monotone, canonical haircuts; heat term dead but indirect effect retained (F19). |
| Stand | Counter-derived cut number and grade stay state-derived. |
| Bunch lot | Grade truth shared at most outlets; failed-cooler truth not shared (F16). |
| Florist outlet | Anti-laundering strong; demand cap and holding truth bypassable via second registered outlet (F16/F17); partial-settlement value error (F5). |
