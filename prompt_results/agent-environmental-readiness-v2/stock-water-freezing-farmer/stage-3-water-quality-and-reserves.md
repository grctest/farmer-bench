# Stage 3 — Water quality and reserves

**Question:** do `reserveQualityReport`, thirst tiers and freeze-driven mortality settle real losses?

## Source-verified mechanics

- `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:295-344`) sets `waterQuality = 1 - frozenFraction*0.9`, computes `usableWaterL = waterReserveL * waterQuality`, `waterDaysRemaining` from daily need, and emits alerts `water frozen` / `water under one day` (`:329-337`).
- `thirstTierForShare` and `allocateSequentialShares` (`livestock-reserves.ts`) ration the usable reserve by herd id order; `dailyMortality` adds `(1 - waterSufficiency) * 0.035` to the expected rate (`:217-220`).
- `conditionDrift` subtracts `(1 - waterSufficiency) * 0.35` from condition (`:162-165`), so water shortage degrades condition before mortality.
- The tick feeds these via `waterAvailabilityForHerd` (`src/farmbench/engine/livestock-tick-helpers.ts:180-210`) and `herdSufficiency`, with regime-aware tMin from `runWx`.

## Gaps / broken

- `winterRationForHousing` assumes confined housing is heated (`grazing.ts:470`), so a confined herd's ration report shows no frozen water while `reserveQualityReport` (called with `heatedWater: herd.waterQuality?.heated === true`, `foundation.ts:232`) shows a frozen share. The same inconsistency documented in the cold-winter audit applies here.
- `dailyMortality` floors head loss below a 0.5 rate, so mild multi-day thirst can degrade condition without any visible head loss on a small herd.

**Verdict:** works — real reserve consumption, condition and mortality. **Runtime-probed: none.**
