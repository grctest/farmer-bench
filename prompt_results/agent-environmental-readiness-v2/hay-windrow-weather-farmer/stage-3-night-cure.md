# Stage 3 - Night cure

Does the Night pass dry windrows on the forage stream and charge spoilage independently?

## Public surface

- Night pass: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls
  `advanceForageNight(next, clock, seed)` once per Night tick (after flower/postharvest passes).
- Engine: `src/farmbench/engine/forage.ts#advanceForageNight` and the private
  `advanceCuring`.
- RNG streams: `src/farmbench/core/rng.ts#RNG_STREAMS` contains `forage`, `forage.spoilage`
  and `forage.combustion`.

## What the design docs promise

`lat.md/crops.md#Forage enterprise`: `advanceForageNight` cures windrows on the `forage`
stream, spoils stored lots on `forage.spoilage`, reconciles provenance quantity to the
remaining ordinary inventory and resolves lab results after the shared turnaround;
`lat.md/livestock-systems#Forage test turnaround` publishes the 3-day turnaround.

## Source trace

- Curing (`advanceCuring`): `drying = max(0, (tMax + tMin)/2 - 8) × 0.45 + (100 - RH) × 0.12`;
  a wet day (`precipMm > 1`) adds +9% moisture, +1 rain hit and -6 quality; moisture is
  clamped to 12..90, quality floored at 35, and status flips to `ready` at the crop's safe-band
  ceiling. It runs deterministically from `dailyWeather` - the `forage` stream is used only by
  lab-test noise (`uniform(seed, 'forage', clock.day, 'test:...')`).
- Spoilage: per active lot, `dailyLossRate = FORAGE_STORAGE[storageId].monthlyLossPct ×
  (moisture > 22 ? 1.6 : 1) / 100 / 30`; the loss is `floor(trackedKg × dailyLossRate)` and
  `consumeInventoryQuantity` removes it from the ordinary inventory lot. Quality drops 1 on a
  loss day and 2 more while heating, and `unsaleable` is set when heating and quality < 60.
- Combustion: a second draw on `forage.combustion`; on a hit the burned kg is
  `min(remaining, held, lot.quantityKg × min(0.2, 0.02 + risk/400))`, inventory is consumed and
  a balanced `losses`/`inventory` ledger entry is posted with a `FORAGE_COMBUSTION` notice.
- Lab tests: after `resultDay` (3 days) an RFV is drawn with ±8 noise, the lot's
  `valueCentsPerKg` is rescaled by `clamp(rfv/100, 0.6, 1.2)` and the inventory lot is
  revalued with `testedRfv`. Resolved tests are pruned.
- Drought withers pasture biomass 2%/day when a drought event or regime is active.
- The budget closure (emergency feed purchase) runs at the end of the same pass.

## What works

- The Night pass is genuinely wired on every Night tick, including owner-only farms (the
  shared `runNightDomainPasses`), and is a no-op without the seam.
- Curing, rain damage, spoilage, combustion and lab resolution are all state mutations with
  persisted records; nothing is notice-only.
- Spoilage and combustion use separate isolated streams, so a fire draw does not perturb the
  spoilage draw.
- The windrow is skipped on its cut day (`cutYearIndex * 365 + cutDay === ordinal`), so a cut
  does not cure the same day.

## What is broken or missing for an AI agent

1. **Integer-floored spoilage (Medium).** `Math.floor(trackedKg × dailyLossRate)` is zero for
   any lot below `1 / dailyLossRate` kg: about 6,000 kg in a barn (0.5%/month), 2,000 kg in a
   bag, 1,200 kg in a bunker and 750 kg in a field stack. The published monthly bands
   therefore never apply to ordinary bale lots - a 1,000 kg barn lot spoils 0% forever -
   while the docs promise 0.5%/month.
2. **Frozen combustion risk (Medium).** `combustionRiskPct` is stamped once at baling and never
   decays; stored moisture is never reduced either, so a 19% bale keeps a ~25% nightly
   ignition chance for the rest of the year with no storage-side mitigation except selling
   it.
3. **Asymmetric loss accounting (Low).** Combustion posts a ledger loss; ordinary spoilage
   only shrinks the inventory lot (and its book value) with no offsetting entry, so the two
   losses are recorded differently for the same physical event.
4. **Regime-bypassed curing (High, shared with stage 2).** `advanceCuring` uses raw
  `dailyWeather(seed, day)`; climate regime, regime solar/wind and field microclimate never
  reach windrow drying.
5. **Budget auto-buy once per year (Medium).** `applyForageBudgetClosure` guards on a notice id
   `${FORAGE_EMERGENCY_FEED_LOT_PREFIX}${yearIndex}`; after the first purchase no second buy
   happens even if the herd consumes the emergency feed and the closure still shows a
   shortfall. It also spends cash without an agent confirmation.

## How to fix

- Accumulate fractional loss per lot (keep a remainder or compare `trackedKg × rate` to a
  stored fractional carry) so small lots lose the published share over time; or set a minimum
  per-lot loss of 0 with a documented floor and lower the barn band accordingly.
- Decay `combustionRiskPct` as a function of stored moisture and days held (or reduce stored moisture over time), and document the recovery path.
- Post the spoilage loss to the ledger with the same `losses`/`inventory` pair combustion uses.
- Route `advanceCuring` through `weatherForRunDay`/`weatherForField` (see stage 2).
- Re-buy only up to the remaining shortfall (guard on inventory, not a yearly notice key) and
  require an explicit budget to be set (it already is) - state the auto-spend in the status
  response.
