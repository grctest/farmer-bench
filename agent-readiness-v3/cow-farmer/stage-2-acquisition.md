# Stage 2 — Acquisition

## Intended behavior (design docs)

`lat.md/livestock.md#Herds` describes herd-level state bounded by `HERD_HOUSING_CAPS`; `lat.md/livestock-systems#Housing and grazing` says `checkHousingCapacity` enforces headroom. `lat.md/crops#Forage enterprise` describes `manage_forage` turning standing hay into baled lots with provenance, and `lat.md/machinery-labor#Inputs and upkeep` describes `order_input` buying catalog-priced inputs with ETA. `lat.md/livestock-systems#Genetics and breeding` implies an agent can buy replacement or bred stock; the post-v2 fix added `adult`/`ageDays`/`bred` purchase options.

## What works now

- `buy_livestock` mutates real state: the seed-1 probe bought 20 dairy cows (`housing:'range'`) for 4,000,000c, posted a balanced `livestock`/`cash` ledger entry, appended a `purchase` movement and minted a genetics record per head (`src/farmbench/tools/livestock/registry-livestock-sales.ts:874-1003`).
- Buying `bred:true` with `daysBred` writes `herd.breeding = { status:'bred', daysBred, species }` directly (`registry-livestock-sales.ts:964-972`), so an agent can start with a near-due cow.
- Housing is enforced: `housing:'pasture'` returns `VALIDATION_ERROR {allowed:['confined','range']}`, and over-cap buys return `HOUSING_CAP_EXCEEDED` (`registry-livestock-sales.ts:855-873`). `HERD_CAPACITY_CAPS` pins dairy 40 / feedlot 60 / beef-cow-calf 40 (`registry-livestock-sales.ts:727-736`).
- `manage_forage {action:'status'}` works and reports bands, windrows, lots, cover days and alerts; `manage_pasture {action:'status'}` works when given a `fieldId`.
- `order_input` works with the correct argument names `{ product:'hay', quantity:200000 }`, returns a delivery dueDay/etaTick and delivers a real inventory lot on the morning tick (`src/farmbench/tools/registry/inputs.ts:30-99`). The 365-day probe ordered 200,000 kg of hay successfully and consumed it down to ~56,000 kg.
- `manage_manure {action:'register', kind:'pit', facilityId, capacityKg}` creates a real storage facility (see stage 6).

## What is broken / missing now

1. **NEW N4 (Critical): buying mature stock crashes the next tick.** `buyLivestock` computes `bornOrdinal = yearIndex*365 + day - ageDays` and writes `bornYearIndex = Math.floor(bornOrdinal/365)` to a genetics record (`registry-livestock-sales.ts:989-1002`). On day 1 with `adult:true` (`ageDays = 450`) this is `-449`, giving `bornYearIndex = -2`. `assertGeneticsRecord` requires `optionalDate` -> `isYear(yearIndex) => value >= 0` (`src/farmbench/engine/state/invariants-advanced-systems.ts:882,1094-1104,1127-1129`), so the next `end_phase` throws `TypeError: genetics record H-002-P0-1-1 is invalid` from `assertStateInvariants` -> `runScheduler` -> `runTick`. The seed-1 probe reproduced this exactly. Because a breedable cow needs `ageDays >= 450` and no 365-day run day exceeds that, `adult:true` is *always* unsafe in year 0 — it is not a late-season edge case.
2. **NEW N5 (Medium): acquisition argument names are undiscoverable.** `order_input` reads `product`/`item` and `quantity`/`qty`, not `productId`/`quantityKg` (`inputs.ts:38-43`); the probe got `UNKNOWN_ID {productId:''}` and `VALIDATION_ERROR {quantity:0}` from the obvious names. `mix_tmr` reads `grainLotId`/`grainKg`/`proteinLotId`/`proteinKg` and requires grain to be 40-85% of the mix (`inputs.ts:365-455`). The advertised descriptions do not enumerate these keys.
3. **Cattle head caps make 500-AU operations impossible (F17 residual).** With caps of 40 dairy / 60 feedlot head, herd AU tops out near 100-140 (`manure-management.ts:93-101`, probe: 20 dairy = 20.3 AU); MMP cannot be triggered by cattle alone (stage 6).
4. **No financing hint in `buy_livestock`.** A cash-only 20-cow purchase consumed 4,000,000c (40% of opening cash); the probe had to lean on a financed parlor to carry the year. The lever catalog only names `bootstrap_herd`.

## Exact fixes

- **N4:** clamp or uplink the genetics birth date in `buyLivestock`. Either write `bornYearIndex: 0, bornDay: 1` when `bornOrdinal < 365` (treat purchased adults as opening-stock births), or relax `optionalDate` in `invariants-advanced-systems.ts#isYear` to allow negative year indices for pre-run births. Add a dispatcher regression test: `buy_livestock { speciesId:'dairy_cow', head:1, adult:true }` then one `end_phase` must not throw.
- **N5:** add explicit keys (`product`, `quantity`, `grainLotId`, `grainKg`, `proteinLotId`, `proteinKg`) to the advertised schemas/descriptions for `order_input` and `mix_tmr` (`src/farmbench/tools/input-schema-fallbacks.ts` or hand-written schemas), and add `product_id -> product`, `quantity_kg -> quantity` aliases in `registry-types.ts#TOOL_ARG_ALIASES`.
- Add `financed`/`loan` options to `buy_livestock` or surface a `bootstrap_herd` lever that names the cash requirement.
