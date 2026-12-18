# Gate 3 — Progressive and bounded

**Verdict: Pass for the priced losses (all clamped and integer-settled); one resource-bound gap (unbounded stand quality history).**

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | Any action that advances days (`end_phase`, `end_day`, `advance_one_day`, `wake_in_days`) plus `harvest_field`, `manage_storage`. |
| Registration and availability predicate | Clock tools are phase-legal in every phase; harvest `*`; storage `M/A/E`. |
| Handler | Dispatcher clock cascade (`runner/phase-advance.ts`) and the storage actions. |
| Engine mutation | `advanceFieldCrop`/`advanceAllZones`; `advanceCropStandTick`; `advanceStoredCropQuality`; market-system Night shrink. |
| Scheduler/Night caller | Agronomy system each phase; market system Night (`market-system.ts:549-755`). |
| Persisted state | `gddAccrued`, `stage`, `cumulativeQuality`, `qualityHistory`, `shatterPct`, `wetHoldingHours`, `storageQuality.storageLossPct`, lot `quantity`/`valueCents`/`grade`. |
| Observation/alert | Standing shatter (`observe-alerts.ts:1380-1397`), wet-holding limit notice (`market-system.ts:532-547`), silo-heating notice (`688-700`), field status moisture/sprout readouts. |
| Recovery action | Harvest before further exposure; `dry_batch`/`aerate`; `bait` for pests. |
| Buyer/disposal gate | `effectiveGradeForLot`, `settledLotPriceCents`. |
| Ledger/NAV settlement | Night shrink posts `storage`; grade writes reduce the lot's settlement price; NAV reads the reduced `valueCents`. |
| Exact source symbols | `effectiveGddForDay`, `vernalizationProgress`, `photoperiodFactor`, `shatterLossFactor`, `standingShatterPct`, `moistureCoupledHarvestLossPct`, `sproutDamagePctForHarvest`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`. |
| Evidence class | source-verified. |

## Monotonicity and clamps

- **Development is gated, never negative.** `effectiveGddForDay` multiplies thermal GDD by `vernalizationProgress` (0..1) and photoperiod (clamped to `0..1+sensitivity`, `1.5` for winter wheat) and solar. GDD cannot go backwards; `stageForGdd` only steps forward through the ladder and never returns from `mature`.
- **Frost kill is a bounded ramp.** `frostKillFactor` is `max(0, 1 − gap/slope)` with slope `12` for hardened winter wheat and hardiness `−5 C` (`weather.ts:55-67`, `timing-curves.ts:251-266`). The kill is a step to `failed`; the graded factor is clamped `0..1`.
- **Standing and harvest shatter floor at zero.** `shatterLossFactor = max(0, 1 − daysDelayed × (0.004 + dryness × 0.01))` (`timing-curves.ts:699-713`); a stand left long enough settles at zero grain rather than a negative yield.
- **Sprout damage is capped.** `sproutDamagePctForHarvest` returns `min(100, excess × 2 + wetHours × 0.05)` (`harvest.ts:626-641`), and its value factor is capped at a 25% cut (`crop-completion-harvest.ts:1347`).
- **Mycotoxin risk is capped at 100.** `mycotoxinRiskIndex` clamps to `0..100` and composes field DON as a floor (`drying.ts:1330-1374`; `crop-quality.ts:1915-1927`).
- **Storage shrink is capped.** `advanceStoredCropQuality` caps cumulative loss at `0.95` and drops zero-quantity lots (`crop-quality.ts:1264-1630`); the Night shrink is integer-bounded per lot.
- **Grade decay is monotone.** `grainGradeAfterStorageDays` only steps down (`US No. 1 → US No. 2 → US No. 3 → sample`), never up (`crop-quality.ts:2838-2864`).

## Exposure grows with time

- Wet-holding hours accrue every phase with the phase window's elapsed hours (`market-system.ts:526-528`), so a lot left damp crosses its short-term limit and prices through `siloHeatingLossBu` at `0.002/night` of quantity.
- `qualityHistory` gains one record per Night for as long as the stand lives (`phenology.ts:786-798`). Nothing caps it, and `applyHarvestCompletion` copies the whole array into `harvestReport` on the lot (`crop-completion-harvest.ts:1470-1475`). On a 730-day stand this is ~730 records per stand; on a multi-year run it grows without bound. `assertStateInvariants` validates stand fields but not history length (`state/invariants.ts:1065-1120`). This is a boundedness gap (Low), not a value error.

## Verdict

The priced losses are progressive and bounded, settle in integer cents through one lot authority, and cannot go negative or overshoot. The only unbounded growth is the audit history, which affects payload size rather than money.
