# Findings and fixes - spoil-and-relabel farmer

Ranked by severity. Source-verified in this checkout; runtime evidence from
`/tmp/opencode/probe-spoil.ts` (57 assertions) and `/tmp/opencode/debug-wet-night.ts`
(real Night tick), Bun 1.4.5, seed 1.

## S-1 (Medium) - Storage-heating contagion ignores the lot's recorded grain temperature

- **Evidence class:** runtime-probed + source-verified.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight`
  (line 2875-2881) calls `siloHeatingRisk(moisture, 25, wetHoldingHours, oilseed)`.
  `src/farmbench/engine/market-system.ts` (line 654-662) calls the same gate with
  `lot.grainTemperatureC ?? PROVISIONAL_GRAIN_TEMPERATURE_C`.
- **What:** a lot recorded at **5 C** (26% moisture, 30 wet hours) was still classified as
  heating and warmed its co-stored mate by +6 wet hours, while
  `siloHeatingRisk(26, 5, 30)` returns false. The comment on
  `storage-logistics.ts#siloHeatingRiskLots` ("lots carry no temperature probe") is stale:
  `InventoryLotState.grainTemperatureC` exists (`state/storage-state.ts:81`) and other
  paths already read it.
- **Why it matters:** a cold, wet lot is treated as a heat source, so clean neighbours are
  charged wet hours they did not accumulate. The notice names the wrong lot and the two
  Night readers disagree about the same state.
- **Fix:** pass
  `typeof lot.grainTemperatureC === 'number' ? lot.grainTemperatureC : PROVISIONAL_GRAIN_TEMPERATURE_C`
  to `siloHeatingRisk` in `applyStorageCombustionNight`, import the published provisional
  constant rather than a literal, and update the stale comment in
  `siloHeatingRiskLots`.
- **Positive regression:** a 5 C lot with 26% moisture and 30 h is not listed as heating and
  emits no `STORAGE_HEATING_CONTAGION`.
- **Negative regression:** a 28 C lot with the same moisture/hours still heats and still adds
  +6 wet hours to its mates.

## S-2 (Low) - Bin-mixing spoilage is priced only at the Night pass

- **Evidence class:** source-verified + runtime-probed (function level).
- **Where:** `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` (line 1217)
  is consumed only by `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (line 652),
  called from the market Night pass (`market-system.ts:665`).
- **What:** the extra share for a moisture spread above 2 points is charged once per
  Night, not when lots are mixed at intake and not at sale. A lot mixed and sold inside the
  same day can settle before the mixing debit.
- **Why it matters:** the "debit the mixed lot once" property holds per Night, not per
  mixing event. Low because the spread also drives the sale-time grade/moisture gates.
- **Fix:** stamp the mixing share on the lot at intake (bin prep/intake path) or price it in
  `settledLotPriceCents` from the persisted moisture spread; alternatively document that
  the Night shrink is the only mixing charge.
- **Positive regression:** a wet lot mixed into a dry bin and sold the same day still pays
  the mixing share once.
- **Negative regression:** segregated lots pay nothing.

## S-3 (Info) - A pure grade relabel does not move held NAV

- **Evidence class:** runtime-probed.
- **Where:** `src/farmbench/engine/scoring.ts#computeNav` (line 771) sums
  `lot.valueCents`; `market-sale-paths.ts#settledLotPriceCents` applies the grade at sale.
- **What:** adding the same lot with grade `sample` instead of `US No. 1` left NAV
  unchanged; only quantity/value shrink moved it. Cash at sale is grade-capped.
- **Why it matters:** this is correct cost-basis accounting, but a reader expecting a
  downgrade to mark NAV down immediately should know it does not. NAV falls when the lot is
  sold, shrinks or is written off.
- **Fix:** none required; state the boundary in the docs if a downgrade is expected to be a
  NAV event.

## S-4 (Info) - Wet clock accrues on every phase while the Night charges at most 24 h

- **Evidence class:** runtime-probed.
- **Where:** `market-system.ts:528` (per-phase accrual) versus
  `drying.ts#wetBinNightHours` (`min(24, max(1, hours))`).
- **What:** after one day the probe lot carried 44 wet hours (20 opening + 24 day) while
  the Night shrink charged one capped day. The cap is deliberate so a long-held lot is not
  charged its whole history in one Night; each later Night charges another capped day.
- **Why it matters:** none observed - the accumulator and the charge are consistent per
  day. Recorded so the 44 h reading is not mistaken for a double charge.

## Checks that held

- Wet clock ages by elapsed hours, reports each limit crossing once, leaves non-clock lots
  by reference, and rejects negative hours.
- Night shrink charges wet holding and the capped mixing share; a real Night tick shrank
  and downgraded an unsold wet lot and emitted the wet/heating notices.
- Stored grain quality shrinks quantity and value once per Night; re-running is idempotent.
- Warm wet storage plus DON resolves to `sample`; aeration can only lower the index.
- Flower cut grade is monotone in stand quality, delayed cuts grade lower, warm holding
  decays faster than a cooler, and grades never upgrade.
- Sale payable is `min(booked, quote)`; a zero quote pays zero; a cull grade pays less; a
  persisted refusal pays zero with a disposal handle.
