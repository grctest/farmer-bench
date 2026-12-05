# 106 Findings and fixes (ranked)

Severity per prompt §6. Resolved items (booking-fee/contract seams live;
single-authority `computeNav`) were re-verified in source and are **not**
listed as open. All claims source-verified; runtime not re-probed.

## F106-03 — High — Pure perennial blocks are outside the pollination loop entirely

**Evidence.** `CROP_POLLINATION` (`bees.ts`) contains apple but not grape,
peach, cherry, or strawberry, so their sensitivity/required-density are 0.
Every consumer — `pollinationOffers`, agronomy flowering tick, Night
delivery gate (`stand === undefined → not delivered`), `harvestBlock`
quality — requires an annual `CropStand` that a dedicated block field never
has (`establishBlock` even refuses fields with a stand: `FIELD_OCCUPIED`).
`rentedHivesForField` computes correctly from contract+seam+health, but for
blocks nothing consumes the result. Advertised capability (rent colonies →
better fruit grade) is dead for the named strategy, including the sole
in-horizon crop (strawberry, sensitivity 0).

**Exact fix.**
1. `src/farmbench/engine/bees.ts#CROP_POLLINATION`: add
   `grape:[0.5,0.5]`, `peach:[1,0.9]`, `cherry:[1,0.9]`, `strawberry:[1,0.9]`
   (published, provisional where needed).
2. `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`: add a
   `bloomStartDay/bloomEndDay` window per crop (synced with
   `APIARY_BLOOM_CALENDAR`); add `perennialBloomActive(block, day)` helper.
3. `harvestBlock`: fold
   `canonicalPollinationFactor({cropId:block.cropId, effectiveHives:
   effectiveHives(state.apiary, contractedIds) + rentedHivesForField(...),
   acres, weather})` into `qualityFactor` before grade thresholds, and fold
   a `contractBloomSpray` dock (see F106-02) into the same factor.
4. `bees.ts` delivery gate + `pollinationOffers`: accept a bearing block in
   its bloom window as delivered/ offerable (fielded offers from block
   profiles, required hives from the new table).

**Proposed regressions.**
- Positive: bearing strawberry block + accepted contract seamed to the
  field + bloom window → delivered colonies > 0, fruit grade/value strictly
  higher than the no-hive control at equal care; apple block likewise.
- Negative: same block with colonies seamed to a *different* field, or
  outside the contract window → factor exactly 1, grade unchanged; caller
  `hiveCount` above live colonies still refused.

## F106-01 — Medium — Standard apple/grape/peach/cherry blocks cannot bear inside 365 days (still open, confirmed)

**Evidence.** `PERENNIAL_PROFILES.bearingAgeYears` = apple 4, grape 3,
peach 3, cherry 5; `harvestBlock` refuses `NOT_BEARING` until
`age ≥ bearingAgeYears`. A block established in year 0 reaches age 1 only.
Disclosure is good (`get_perennial_status` `paybackBeyondHorizon`,
`get_perennial_profiles` `noMonetizationPath`) and capital is recoverable
via structure resale, so this is Medium, not High. Strawberry (1 yr,
provisional, haircut) is the only in-horizon monetizer — and is pollination-blind (F106-03).

**Exact fix (product decision, pick one; do not silently shorten ages).**
Preferred: scenario seeding only — `establishBlock` gains an optional
scenario-authored `establishedYearIndex` offset used by opening-scenario
builders (never a tool argument), so a *pre-bearing-start* orchard can be
the opening enterprise; tool-established blocks keep true ages. Alternative:
publish a dwarf/rootstock profile row with `bearingAgeYears: 1` beside
strawberry, tagged provisional like `FAST_BEARING_PERENNIAL_PROVISIONAL`.

**Proposed regressions.**
- Positive: opening scenario with a 4-year-old apple block harvests in
  year 1; tool-established apple block still refuses `NOT_BEARING` in year 1.
- Negative: caller cannot pass an age/backdate through
  `establish_perennial_block` (schema stays closed; unknown keys refused).

## F106-02 — Medium — Bloom-spray breach never docks fruit grade (still open, confirmed)

**Evidence.** `contractBloomSpray` is live and state-derived; breach docks
the *apiary fee* 25% when uncoordinated and can hit beekeeper standing via
drift complaints. But `harvestBlock` grade ignores spray entirely, and the
annual `beeHazardYieldFactor` (×0.88) runs only in the dry_bean/sunflower
harvest branch as a value factor. The orchard pays no grade price for
spraying bloom beside rented hives.

**Exact fix.** In `harvestBlock` (and the F106-03 pollination fold): compute
`contractBloomSpray(state, fieldId, coveringContract)` for any accepted
contract on the field; if breach and hives were present, multiply
`qualityFactor` by `beeHazardYieldFactor({sprayedAtBloom:true,
coloniesForaging:true})` (0.88) and stamp `bloomSprayDock` on the lot;
coordinated sprays (notice active) exempt, mirroring `beekeeperFallout`.
Annual path: move the bee-hazard multiply out of the dry_bean/sunflower
branch to all pollination-sensitive crops, field-seamed (`rentedHivesForField > 0`
or on-farm seam), not any-colony-anywhere.

**Proposed regressions.**
- Positive: bearing block + rented hives + uncoordinated in-window
  `spray_field` order → lot grade/value 12% lower than the no-spray control;
  order id recorded.
- Negative: coordinated spray, fungicide-only spray, or spray outside the
  contract window → grade unchanged; proposed (not active/complete) spray
  order → unchanged.

## F106-04 — Medium — No public rent-in creation path; public contracts are always rent-out from own colonies

**Evidence.** `manageApiaryContracts` accept branch hard-codes
`direction: 'rent-out'` and draws `colonyIds` from `state.apiary` only.
`direction: 'rent-in'` exists in the type and in Night cost settlement
(debit `contractor_expense`), but grep finds no non-test creator. An
orchard farmer with no colonies cannot hire colonies in through the public
surface; they must first buy/establish their own.

**Exact fix.** Add `direction` to the offers/accept flow:
`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`
publish neighbour-beekeeper rent-in offers (catalog fee band, neighbour
colony count cap), and accept branch posts the deposit as
`contractor_expense` debit with `direction:'rent-in'`; `rentedHivesForField`
already handles either direction via `colonyIds`+seam.

**Proposed regressions.**
- Positive: colony-less farm accepts a rent-in offer → contract persists,
  deposit posts once, hives count at the seamed field (annual path today;
  block path after F106-03).
- Negative: rent-in accept with insufficient cash → `INSUFFICIENT_FUNDS`
  with enabling tool; duplicate accept → `DUPLICATE_YEAR`, no second posting.
