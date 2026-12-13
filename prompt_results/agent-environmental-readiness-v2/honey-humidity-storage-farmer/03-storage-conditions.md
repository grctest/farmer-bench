# Stage 3 - Storage conditions: warm/humid downgrade and cool crystallization

Verdict: **PARTIAL**. The suitability rules are live, but the storage action trusts caller climate and applies one climate to every colony and lot.

## What works

- `dryStorageSuitability` (`apiary-quality.ts` 246-301):
  - temperature above 30 C adds up to 10% loss;
  - humidity above 65% adds up to 15%;
  - moisture above 18.6% adds up to 20%;
  - total loss is `min(60, loss * sqrt(days))`;
  - grade after days degrades A/B/C/processing by loss bands (287-294), and
    `keepable` is false at processing.
- Cool storage crystallizes: `crystallized: input.tempC < 10 && input.days > 90`
  in both `dryStorageSuitability` (285) and `apiaryStorageQuality` (367, 389).
- `honeyStorageTempC` (303-307) models shaded/insulated storage as
  `15 + (ambient - 15) * 0.6`.
- `apiaryStorageQuality` (338-392) takes the worse of storage-suitability
  grade and honey grade and returns a price multiplier.
- `manage_bees action=storage`/`dry_storage` is routed
  (`registry-livestock-bees.ts` 260-261) to `manageBeesStorage`
  (`registry-livestock-bees-storage.ts` 17-133): it computes suitability,
  writes storage fields to every colony, regrades and revalues every
  `honey_extracted` lot, charges carryover storage cost, and returns the
  details.

## What is broken for an agent

1. **Caller climate is authoritative.** `manageBeesStorage` reads
   `tempC`, `humidityPct` and `days` from the tool arguments
   (`registry-livestock-bees-storage.ts` 33-39) and uses them to grade and
   revalue the lots (`43-77`). Nothing cross-checks them against the persisted
   weather-derived storage state; the agent can declare ideal conditions and
   raise grades. See F35-01.
2. **One climate for all colonies and lots.**
   `state.apiary.map(entry => ({...entry, storageTempC: tempC, ...}))`
   (`registry-livestock-bees-storage.ts` 57-64) broadcasts a single set of
   conditions, and every honey lot is regraded by the same `stored.grade`
   (`66-77`). See F35-02.
3. **Ratchet over the year.** `days` defaults to `entry.storageDays ?? 180`
   and the nightly `advanceHoneyStorage` increments `storageDays` up to 365
   without ever resetting it per lot or per harvest
   (`apiary-quality.ts` 309-336; `bees-winter-storage.ts` 107-118). Loss grows
   with `sqrt(days)`, so late-season honey is downgraded for the whole year's
   accumulation even if current conditions are perfect. See F35-03.

## Fix

- Make the tool read-only for climate (or clamp caller values to the persisted
  weather-derived state) and regrade from the persisted state only (F35-01).
- Track storage conditions per lot, not per colony (F35-02).
- Reset or window `storageDays` at each harvest (F35-03).
