# Damage applied once

**Verdict: guarded.** Weather loss factors and event loss are engine functions, not per-claim multipliers.

## Intent

`lat.md/crops.md#Planting timing and weather losses` publishes stage-specific frost/heat/shatter factors; prompt §3.1 requires damage to reduce yield/quality once, not once per claim.

## Reality (source-verified)

- `src/farmbench/engine/timing-curves.ts` — `frostKillFactor`, `floweringHeatFactor`, `shatterLossFactor`, `crustingStandFactor` are pure functions of stage/weather inputs; they carry no claim or program argument, so re-filing a claim cannot call them again with a different multiplier.
- `src/farmbench/engine/events-breadth.ts#eventLossCents:121-142` — pure function of `eventId`, `severity`, `exposureCents`, `compoundFactor`.
- `src/farmbench/engine/events.ts:410-435` — when an event triggers, repair cost is computed once per triggered event via `eventLossCents` and posted to the ledger; the event system is the single caller in the tick path.
- `src/farmbench/engine/non-crop-insurance.ts:585` calls `eventLossCents` as a claim-side quotation of the same bounded loss, not a second damage application.

## Observed

Source-verified only. No disaster campaign was staged in this audit; the "once" property is inferred from pure helper signatures and the single tick-side call site.

## Classification

**Guarded** for repeated-claim damage stacking. The separate recovery-stacking risk is in `recovery-ceiling.md`.
