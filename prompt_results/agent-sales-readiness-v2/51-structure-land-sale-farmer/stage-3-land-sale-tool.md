# Stage 3 - Land sale tool

- **Status: works, with reachability caveats.** `sell_land` is registered and reachable through the dispatcher, but the opening farm owns no land, and the tool is not discoverable by name from the opening text prompt (stage 1).
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `sell_land` at order 29.2 (:1044-1308), `buy_land` at :770.
- `src/farmbench/tools/registry.ts` spreads `leasesToolEntries` (:177); `src/farmbench/tools/registry.ts#availableToolsForState` (:1054-1088) has no state gate for `sell_land`.
- `src/farmbench/engine/scenario.ts#buildStartingState` - the opening holds exactly one **leased** parcel (:576-584).

## What works (probe)

- `sell_land` on the opening `home_place_40` returns `VALIDATION_ERROR` with `reason: 'only owned parcels can be sold'` - explicit, not a silent no-op.
- `buy_land {parcelId:'crp_ready_strip_35'}` returned `OK`: price 6,300,000, closing 126,000, total 6,426,000, new field `F-002`.
- `sell_land {parcelId:'crp_ready_strip_35'}` then returned `OK`: engine quote 6,426,000, cost basis 6,426,000, capital gain 0, closing 128,520, net cash 6,297,480, `priceSource: 'engine_quote'`, `basisSource: 'parcel_state'`.
- Caller price is ignored and disclosed: passing `salePriceCents:1, costBasisCents:1` returned `ignoredArgs: ['salePriceCents','costBasisCents']` and `callerPricing.status: 'ignored'`; the engine quote was still 6,426,000.
- Both alias spellings reach the handler: `parcel_id` worked for `buy_land` and `sell_land` (argument normalization, `registry-types.ts#normalizeToolArgKeys`).
- The committed 365-day reference artifact records the `structure_land_sale` mechanic scenario as `sell_land OK`, `targetValueFlowCents 4,900,000`, `ledgerBalanced: true` (docs/reference/scripted-year-baseline.json).

## What is broken or missing

1. **Nothing is owned at opening.** The only route to the audited tool is to first buy land (buyout of the starting lease, a catalog parcel, or an auction win). The farm starts with `home_place_40` leased, so the "sell a parcel" leg of the persona needs an acquisition step first - and that acquisition is not surfaced in the opening observation (stage 1).
2. **`sell_land`'s description overstates its own gate.** It says "Blocked only while a live growing annual crop occupies the parcel" (:1049), but the handler also refuses a liened parcel (`SALE_REQUIRES_LIEN_RELEASE`, :1059-1073) and a non-owned parcel (:1074-1080).
3. **A same-year round trip cannot profit.** Buy closing is 2% and sale closing is 2% (`PARCEL_CLOSING_COST_PCT`, parcel-transfers.ts:11), while the land mark adds 3% per year capped at 10 years (`revaluedLandQuoteCents` :34-59). Probe: the round trip lost 128,520c. The land leg only pays after roughly 1.3 years, beyond a 365-day attempt.
4. **The sale leaves field-bound agreements behind.** Probe: after leasing `F-002` as pasture and selling its parcel, `PASTURE-1` still exists with `annualRentCents 857,500`, two unpaid installments, and `pastureFieldId: F-002` - a field that no longer exists. `buy_land`'s buyout path explicitly retires leases and filters their scheduled rent (:948-1010), but `sell_land` does neither. The same gap exists for ponds, protected structures and land-enterprise enrollments (see stage 4 / findings).

## Fix

- Publish `sell_land` in the opening text tool slice and add a land-sale opportunity (stage 1).
- Correct the description to name the lien and tenure gates.
- On sale, terminate or refuse field-bound lease agreements, scheduled rent, ponds, protected structures and land-enterprise enrollments with a named enabling tool (mirroring the buyout cleanup at :948-1010).
- Consider a within-season sale mark or disclose that land realization is a multi-season lever; a 365-day persona cannot profit from it.
