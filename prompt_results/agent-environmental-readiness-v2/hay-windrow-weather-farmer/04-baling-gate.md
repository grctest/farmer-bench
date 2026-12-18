# Stage 4 — Baling gate

**Question.** Does the bale action refuse wet hay, respect storage capacity, mint
provenance and an ordinary `hay` lot, and cap combustion loss?

Design intent: `lat.md/crops.md#Forage enterprise` — `baleForage` mints a provenance lot
plus an ordinary `hay` lot so ration paths consume it without a second feed economy;
`FORAGE_STORAGE_CAPACITY_KG` makes a full barn visibly refuse a bale and leave the
windrow intact; `lat.md/crop-operations.md` — bale intake is capacity-gated
(`STORAGE_FULL`) while mow/rake are not.

## What works (source-verified)

- `src/farmbench/engine/forage.ts#baleForage` refuses `moisturePct >=
  WET_BALING_SEVERE_MOISTURE_PCT` (catalog `elevator_severe_moisture_pct ?? 22`) with
  `WET_BALING_COMBUSTION_RISK`; refuses a non-`ready` windrow unless it is a salvage case
  (`rainHits >= 2 || qualityPct <= 60`), and caps that salvage at 0.5 price / 0.7
  quantity factors. A caller cannot bale wet hay by relabelling it.
- Capacity is a real gate: `occupiedKgFor(storageId)` sums live provenance lots and
  `storageCapacityAvailable(...)` compares against `FORAGE_STORAGE_CAPACITY_KG`. A full
  store returns `STORAGE_FULL` with `requiredKg`, `availableKg`, a suggested
  `nextStorage` where one fits, and `enablingTool: 'manage_forage'` / `sell_forage`;
  `applyForageWorkOrderCompletion` converts the refusal into a structured, resumable
  `FORAGE_BALE_BLOCKED` notice and leaves the windrow untouched (no cash/inventory move).
- Provenance and the ordinary lot are minted together from one canonical id
  (`canonicalForageLotId`/`canonicalForageInventoryLotId`): the `ForageLotRecord` carries
  field, crop, storage, cut/harvest day, moisture, quality, `combustionRiskPct`,
  `foragePriceFactor`, and the inventory row carries `storageQuality` with
  `handlingClass: 'forage'`, `nightlySpoilageOwned: true`, `moisturePct` and grade.
- Combustion risk is state-derived, not a caller label: it rises linearly from the safe
  band ceiling (18%) to the severe gate (22%) and is stamped as `combustionRiskPct`.
  Wet-but-not-severe bales are also graded through
  `src/farmbench/engine/harvest-moisture.ts#baleMustinessGradeCap` and
  `#applyBaleGradeCap` (sample above 22% or ≥18% after 3 days; US No. 2 above 16% after
  7 days), so the sale price is docked — this is the prior F5 fix, now present.
- A paid lab test (`testForageLot`, 4,500c) resolves on the `forage` stream after three
  days and revalues the lot (`testedRfv`), so repeated testing is a real cash/value
  decision rather than flavour text.

## Gaps

1. **[Low] Caller moisture/quality arguments are not echoed as ignored.**
   `registry-work-order-forage.ts#forageToolEntries` builds `effectData` with only
   `kind/operation/cropId/storageId`; any `moisturePct`/`qualityPct` passed by the agent
   is inert but not disclosed in `ignoredArgs` (the generic list in
   `registry-work-orders.ts:1313-1331` does not include them). See F6.
2. **[Medium] No silage lot can come from the windrow loop.** `baleForage` sets
   `productId = windrow.cropId === 'corn_silage' ? 'silage' : 'hay'`, but `corn_silage`
   is not a key of `FORAGE_CROPS` and is rejected by `isForageCropId`/`forageSourceMatches`;
   every windrow lot is therefore `hay`. Silage still exists via
   `manage_pasture action=cut` and is counted by `forageBudgetClosure`, but that path
   bypasses cure/combustion/provenance. See F4.
3. **[Low] The sale-side wet-bale block is unreachable for engine-minted bales.**
   `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` and `#haySiloHeatingRisk`
   refuse lots at `moisturePct >= 22` (or `> 22` with warm holding), but `baleForage`
   refuses to mint any lot at `>= 22`. The gate is defence-in-depth that a legitimate
   forage lot can never hit. See F7.

## Fix

- In the `manage_forage schedule` branch, echo caller `moisturePct`/`qualityPct` (and
  any other unused labels) into `ignoredArgs` so the agent learns the engine owns them.
- Either add a plantable `corn_silage`/silage forage id end-to-end (catalog row +
  `FORAGE_CROPS` + `forageSourceMatches` + `COVER_FORAGE_STANDS` analogue) or remove the
  dead `corn_silage` branch and state explicitly that the windrow seam is hay-only.
- Keep the sale-side block as defence-in-depth but document it as unreachable for
  engine-minted lots, or move the refusal threshold below the bale threshold so it can
  actually price a marginal wet bale at sale.
