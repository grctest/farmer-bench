# Findings and fixes — spoil-and-relabel farmer

Severity order. Every finding is source-verified against this checkout; none was
runtime-probed (no targeted test was indispensable).

## S-1 (Medium) — Night heating contagion ignores recorded grain temperature

- **Where:** `applyStorageCombustionNight` in `src/farmbench/engine/infrastructure-assets.ts:2876`.
- **What:** `siloHeatingRisk(...)` is called with a literal `25` °C for every lot, ignoring
  `lot.grainTemperatureC`. A cool bin and a hot bin heat their neighbours identically, and a
  lot stored cold can be classified as heating. `siloHeatingRisk` and the tool readout in
  `src/farmbench/tools/registry/storage.ts` do use the recorded temperature when present.
- **Fix:** pass `typeof lot.grainTemperatureC === 'number' ? lot.grainTemperatureC : PROVISIONAL_WARM_GRAIN_TEMP_C`
  (import the published provisional constant used by the observation) instead of `25`, and
  label the fallback in the emitted notice.
- **Why it matters:** the test's "silo heating must debit the mixed lot once" property is
  satisfied, but the trigger is not the lot's own truth.

## S-2 (Low) — Mixing share is priced only inside the Night shrink

- **Where:** `binMixingSpoilageShare` (`src/farmbench/engine/storage-logistics.ts:1217`) →
  `grainNightShrinkLossBase` (`src/farmbench/engine/drying.ts:649`).
- **What:** the share is consumed by the Night shrink formula; no tool or observation prices
  a mixed lot at the moment of mixing. A lot that is mixed and sold inside the same day is
  not debited for the mix before settlement.
- **Fix:** expose the same `binMixingSpoilageShare` computation in the bin-intake path
  (`storageCapacityAvailable`/bin prep) so mixing is stamped on the lot at intake, or price
  it in `settledLotPriceCents` from the persisted moisture spread.
- **Why it matters:** "must debit the mixed lot once" holds only once per Night, not once per
  mixing event.

## S-3 (Low) — Wet holding limit crossings are reported but not priced directly

- **Where:** `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:796`).
- **What:** the function returns `limitsReached`; the cash consequence comes from the
  separate shrink pass reading `wetHoldingHours`. There is no notice per reached limit in the
  function itself, so an agent that never opens storage status may miss it.
- **Fix:** have the market Night caller emit a once-per-lot `WET_HOLDING_LIMIT` notice from
  `limitsReached` (stable id keyed by lot and limit), mirroring the overflow notice pattern.

## Confirmed-strong behaviours

- Wet clock, stored-crop quality and flower decay run on Night, not as advisory reads.
- Unsafe moisture resolves to `sample` at every outlet and is priced by the canonical table.
- Flower grade is stamped at harvest and decays monotonically; a later relabel cannot upgrade it.
- Booked value is a ceiling: payable is `min(booked, graded quote)` and a zero quote pays zero.
