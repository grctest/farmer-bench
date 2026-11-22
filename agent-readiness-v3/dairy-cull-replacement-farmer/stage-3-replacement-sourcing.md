# Stage 3 — Replacement sourcing

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` says replacement rate sets cull-and-replace pressure and `lat.md/livestock-systems.md#Welfare and husbandry`/`lat.md/livestock-systems.md#Housing and grazing` require honest baselines and `HOUSING_FULL` headroom. `lat.md/tool-catalog.md#Field and animals` says livestock mutation tools are advertised only once a herd exists. A turnover agent should be able to price a replacement honestly, respect housing caps, and source a productive milker that actually produces.

## What works now

- `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock:796`) resolves species against the animal catalog, uses the catalog `purchase_price_cents_per_head` (dairy cow = 200,000c/head in the probe), checks cash, posts a balanced `livestock`/`cash` ledger entry, appends a `purchase` movement and seeds a `role: 'replacement'` genetics record (`:910-1002`). Caller can pass `housing`, `housingId`, `ageDays`/`daysSinceBirth`, `adult`, `bred`/`daysBred` and `counterpartyId`.
- Housing cap is enforced when a `housingId` is supplied: `checkHousingCapacity` (`src/farmbench/engine/housing.ts:334-351`) returned `HOUSING_FULL` for 6 head into a 5-head freestall in the seed-1 probe; a 5-head buy into the same facility succeeded. Species caps (`HERD_CAPACITY_CAPS`) backstop the no-housing path.
- A bred purchase is possible: `buy_livestock {bred:true, daysBred:270}` returns OK (probe) and the calving/colostrum path is live (corroborated by the related v3 `cow-farmer` audit: calving on day 14 with a colostrum reserve). The agent does not need to select matings.

## What is broken / missing now

1. **No mature productive replacement can be bought.** `adult:true` forces `ageDays >= 450`, and any `ageDays` greater than the current run day makes `bornOrdinal = day - ageDays` negative; `bornYearIndex` becomes negative and `assertGeneticsRecord` rejects it on the next tick (`src/farmbench/engine/state/invariants-advanced-systems.ts:882,887`). Seed-1 probe: `buy_livestock {adult:true, bred:true, daysBred:270}` returned OK, then the first `end_phase` threw `TypeError: genetics record H-002-P0-1-1 is invalid`; `ageDays:2000` reproduced the same crash. Since a 365-day run's day never reaches 450, there is no safe way to state a mature age. This blocks the documented "buy adult replacement" path entirely. (DCR-01)
2. **Age-less buys are treated as newborn and die out.** With no `ageDays`, no `daysSinceBirth` is written (`registry-livestock-sales.ts:963`), so the herd is aged 0. Seed-1 probes: 20 head → 6 by day 2 and → 0 by day 7 unfed; 10 head → 0 by day 60 even when fed 400 kg/day from the opening layer-ration lot. Health decayed 100 → 82 → 46 → 12.5. A purchased "replacement dairy cow" therefore behaves as a calf with calf-level attrition; the agent cannot honestly plan a productive stall from a buy. (DCR-02)
3. **Housing cap is only enforced when the caller names a housing facility.** A bare `buy_livestock` after `create_housing {capacityHead:5}` still added 10 head to the species pool (probe reached 20 head), because `requestedHousingId` falls back to the herd's (absent) `housingId` and the species cap wins (`registry-livestock-sales.ts:842-873`). An agent that creates stalls and assumes they constrain purchases will overfill them. (DCR-05)
4. **Purchase price vs cull value is a large immediate loss.** The probe bought at 200,000c/head and a same-day cull settled at ~127,741–131,692c/head, before any productivity. Overpaying is punished, but there is no tool that previews the replacement's expected lifetime milk or its cull value, so the agent cannot price the trade. (DCR-10)
5. **Feed procurement for replacements is awkward.** `order_input {product:'tmr-ration', quantity:5000}` returned only `{supplierId: null}` in the probe and no lot appeared in inventory; the opening 2,000 kg of `layer-ration` was the only usable feed. The agent cannot rely on buying feed to rear a replacement through the year. (DCR-13)

## Exact fixes

- Clamp the genetics birth date in `buyLivestock` (`registry-livestock-sales.ts:989-1002`) to a valid pre-run date, e.g. `const bornYearIndex = Math.max(0, Math.floor(bornOrdinal / 365)); const bornDay = bornYearIndex === 0 ? Math.max(1, bornOrdinal) : bornOrdinal - bornYearIndex * 365;`, or relax `isYear` in `invariants-advanced-systems.ts` to permit negative birth years. Add a dispatcher regression test that buys an adult cow and runs one `end_phase` without throwing.
- Give purchased adults an honest production baseline: seed `daysSinceBirth` from `ageDays`, and when `adult`/`ageDays >= 450` is requested, seed a starting lactation curve from `calibratedPeakYieldKg()` rather than `lactationDay: 0`. Add a probe asserting a bought adult survives 30 days at baseline feed.
- Default `buy_livestock` to the active housing facility when exactly one exists, so `create_housing` headroom is respected without an explicit `housingId`; keep the species cap as a fallback.
- Publish `purchasePriceCentsPerHead`, expected `peakYieldKg` and projected `cullValueCentsPerHead` in the buy tool result or a read-only preview so the replacement trade can be priced.
- Advertise the real `order_input` argument names and make an unfilled order emit a `pendingInputs` alert with its due day (the `pendingInputs` seam already exists in `buildObservation`).

## Findings

DCR-01, DCR-02, DCR-05, DCR-10, DCR-13.
