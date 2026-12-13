# Stage 3 - Lay response

Does `layerLayMultiplier` change the daily egg count from the persisted light hours and
molt state?

**Verdict: YES for light, YES for molt through the caller, but the multiplier itself does
not read molt.**

## Source path

`src/farmbench/engine/poultry.ts#layerLayMultiplier` (lines 642-655):

```
if (batch.phase !== 'laying') return 0;
const light = batch.photoperiodHours ?? 12;
const lightFactor = clamp((light - 10) / (14 - 10), 0, 1);
const age = layerAgeFactor(batch, clock);
const shellFactor = (batch.shellQualityPct ?? 96) / 100;
return round(lightFactor * shellFactor * age, 3);
```

Molt suppression is applied by the caller, `layerProductionFactor`
(lines 684-713): a laying batch with `moltDay !== undefined` contributes a flat `0.15`
instead of `layerLayMultiplier`, bird-weighted across batches.

The multiplier then reaches egg accrual in
`src/farmbench/engine/livestock-tick-helpers.ts` (lines 542-550):

```
dailyProductUnitsPerHead * yieldMultiplier * (wildlife ? 0.9 : 1)
  * min(1, layingHead / head) * layerCycle.multiplier / 4
```

so each of the four ticks adds a quarter of the daily egg units, and the units are capped by
live head.

## What works

- Light is monotone and bounded: 10 h or less gives 0, 12 h gives 0.5, 14 h or more gives 1
  (before shell and age).
- Molt really suppresses output to 0.15 for `MOLT_RECOVERY_DAYS = 45` (line 33), and
  recovery restores shell quality (lines 845-861).
- The flock head cap prevents extra batch rows from minting birds (lines 700-702).

## What is weak

- The molt branch in `layerProductionFactor` hard-codes 0.15 rather than folding molt into
  `layerLayMultiplier`; a caller of the exported multiplier (including the status tool) sees
  no molt effect (LPE-05).
- Shell quality is a static batch field: set to 100 at registration, 96 on placement,
  -6 on molt and +4 per recovery night. It does not respond to feed quality or herd health
  (LPE-06), although the lens expects shell quality from feed and health.
- The age factor is only applied when a clock is supplied; the status tool omits it
  (LPE-02).

## References

- Design intent: `lat.md/livestock-systems.md#Nutrition and growth`.
- Source: `src/farmbench/engine/poultry.ts#layerLayMultiplier`,
  `src/farmbench/engine/poultry.ts#layerProductionFactor`,
  `src/farmbench/engine/livestock-tick-helpers.ts`.
