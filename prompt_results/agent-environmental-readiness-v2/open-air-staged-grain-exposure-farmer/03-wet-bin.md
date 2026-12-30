# Stage 3 — Wet bin

## Scope

Does the wet-bin spoilage rate apply per hour when a damp lot enters storage?

## What exists (source-verified)

- `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` (`src/farmbench/engine/drying.ts:687`).
- `wetBinSpoilageBu(quantity, hours, rate, prepMultiplier)` (`drying.ts:591`)
  compounds the hourly rate: `round(quantity × (1 − (1 − rate)^hours) × prep)`.
- A wet lot gets a wet-holding clock at harvest
  (`withWetHoldingClockAtHarvest`, `drying.ts:1795`) when harvest moisture is
  above the handling profile's `safe_storage_moisture_pct.max`, with a limit
  from `short_term_holding_hours.min` (corn 24 h, soybean 72 h, wheat 48 h in
  `src/farmbench/catalog/data/grain-handling.json`).
- `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:959`)
  runs once per phase in the market system (before the Night-only block) with
  the completed phase window: 6 h morning, 5 h afternoon, 4 h evening, 9 h
  night = 24 h per full day.
- The Night pass calls `wetBinSpoilageBu(quantity, min(24, max(1,
  wetHoldingHours)), WET_BIN_SPOILAGE_RATE_PER_HOUR, prep)` through
  `grainNightShrinkLossBase` (`drying.ts:748–758`). The daily cap of 24 h is
  deliberate (`wetBinNightHours`).
- `binPrepSpoilageMultiplier` (`storage-logistics.ts:837`) supplies 0.6
  (prepped), 0.45 (baited) or 1.0 (unprepped/absent/stale).

## Runtime evidence (`runtime-probed`, seed 1)

Source: `probes/probe-wet-bin.seed1.ts` / `.out`. Two 10,000 bu wet (22%)
corn lots with a 24-hour clock, one binned and one staged, cold (10 °C), walked
through a full day from morning on day 210.

| Completed phase | Elapsed h | Wet hours (binned) | Wet hours (staged) | Quantity after tick |
|---|---|---|---|---|
| morning | 6 | 6 | 6 | 10,000 / 10,000 |
| afternoon | 5 | 11 | 11 | 10,000 / 10,000 |
| evening | 4 | 15 | 15 | 10,000 / 10,000 |
| night | 9 | 24 | 24 | 9,704 / 9,704 |

- The Night tick charges exactly the 24-hour rate: `wetBinSpoilageBu(10000, 24,
  0.001, 1) = 237` bu, ×1.25 storage-sensitive = 296 bu. Both binned and staged
  lots land on 9,704 bu.
- Direct helper: 1 h = 10 bu, 6 h = 60, 12 h = 119, 24 h = 237 (unprepped);
  prepped 0.6 gives 6 / 36 / 72 / 142.
- `WET_HOLDING_LIMIT` notices are emitted once for each lot when the clock
  crosses 24 h (probe `notices` array, one per lot).
- The clock advances on every phase even when the lot is not in a structure; a
  staged wet lot is charged 24 h on the same schedule as a binned one.

## What works

- The hourly rate really compounds per hour across the phase clock (6 / 11 /
  15 / 24), not once per day at the Night.
- A damp lot entering storage is priced at the correct branch, with the bin-prep
  multiplier applied from the persisted prep stamp.
- The wet-holding limit notice fires, and the wet clock is visible in
  `get_storage_status` and the observation lot slice.

## What is broken or missing for an AI agent

1. **Wet-outdoor and wet-bin are the same price.** Because the wet branch runs
   before `stagedOutdoor`, an uncovered damp pile outside loses the same 296 bu
   as a damp bin; the uncovered and vermin multipliers never reach a wet lot.
   The prompt's two hazards (outdoor exposure + wet-bin spoilage) are not
   additive for the lots that need them most.
2. **No weather/evaporation input.** The wet clock advances 24 h every day
   regardless of wind, rain or ambient humidity; there is no `drydown` credit
   outdoors, so an agent cannot dry a damp lot by staging it.
3. **The clock starts at harvest, not on wet-bin entry.** A wet lot left
   unstored keeps accumulating hours and reaches a "wet bin" limit notice even
   though it was never in a bin (probe: `LOT-STAGED-WET` notice).
4. **One-day cap hides long holds.** `wetBinNightHours` caps at 24 h per Night,
   so a lot held 60 h is charged 24 h per night, which is correct per day, but
   the per-hour readout (`wetHoldingHours`) can run far ahead of what was
   actually charged. The readout does not say how many of the held hours were
   priced.

## Evidence class

- `runtime-probed` for the phase table, loss and notice
  (`probes/probe-wet-bin.seed1.out`).
- `source-verified` for the hourly helper, caps and prep multiplier.

## How to fix

- Branch the Night shrink on physical location: charge `wetBinSpoilageBu` only
  when the lot has a compatible structure; for an unstored damp lot charge
  `wetBinSpoilageBu(...)` **plus** the `openAirExposureLossBu` uplift (or a
  combined "damp outdoor" formula) so the uncovered/vermin hazard is real for
  damp grain.
- Add the ambient drydown credit from `weatherForStateRead` to the wet clock
  (evaporation reduces wet hours per phase outdoors).
- Publish how many wet hours were actually priced on the last Night in
  `grainStorageRiskReadout` (`wetHoursPricedLastNight`).

