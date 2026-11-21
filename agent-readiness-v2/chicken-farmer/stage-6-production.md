# Stage 6 — Production: pullet-to-lay, photoperiod, molt and egg units

**Agent goal:** move pullets to lay on schedule, use light and (optionally) a forced molt to raise egg output, and actually bank sellable egg units.

**Intent:** `lat.md/livestock.md#Poultry lifecycle and hatchery`, `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/simulation.md#Determinism`.

## Intended behavior

Published lifecycle constants are 21-day incubation, 126-day pullet rearing, 63-day broiler grow-out, 45-day molt recovery, 120¢/hatching egg, 2,500¢ molt, light window 8–18 h with 14 h stimulatory (`src/farmbench/engine/poultry.ts:19-33`; `lat.md/livestock.md#Poultry lifecycle and hatchery`). `advanceLayerProgramNight` should move `rearing → laying` (layers) or `rearing → finish` (broilers) and apply photoperiod/molt multipliers to **new production**; `layerLayMultiplier` should scale the layer herd's daily product units (`src/farmbench/engine/poultry.ts:351-435`). Calibrated FCR/grow-out/mortality baselines are documented as authoritative (`lat.md/livestock-systems.md#Nutrition and growth`; `src/farmbench/engine/calibrated-livestock.ts:41`).

## What works now (verified, seed 1)

- `advanceLayerProgramNight` flips `rearing → laying` at 126 days for layers / `rearing → finish` at 63 days for broilers, using placement day and clock day (`src/farmbench/engine/poultry.ts:374-394`), and runs on owner-only farms (CF-2 FIXED, `src/farmbench/engine/labor-system.ts:547-548,585-595`).
- `layerLayMultiplier` is a clamped light factor `max(0,(hours-10)/4)` × shell-quality fraction, returning 0 for non-laying batches (`src/farmbench/engine/poultry.ts:352-362`).
- `startForcedMolt` charges 2,500¢, drops shell quality by 6, increments `moltCount`; `advanceLayerProgramNight` restores +4 shell after 45 days and forces the multiplier to 0.15 while molting (`src/farmbench/engine/poultry.ts:314-349,395-420`).
- Daily egg accrual is real: `advanceHerdForTick` applies `animal.daily_product_units_per_head` (0.85/day for layers) each tick gated by feed/water sufficiency, and `collect` turns it into a saleable lot (`src/farmbench/engine/livestock-tick.ts:697-732`; `src/farmbench/tools/livestock/registry-livestock.ts:439-698`). Probe: a fed 60-head flock accrued 1,122 units over 23 days (~51/day) and a 155-head flock 1,253.75 in one day after chicks were placed.

## What is broken or missing now

**CF-9 (High, STILL OPEN) — the lay multiplier hairs the stored egg pool every night.** `advanceLayerProgramNight` computes

```ts
const productUnits =
  multiplier < 1
    ? Math.floor((herd.productUnits ?? 0) * multiplier)
    : herd.productUnits;
```

at `src/farmbench/engine/poultry.ts:421-424` and writes it back to the herd (`:425-432`). With a laying batch at 14 h light and 96 % shell, `layerLayMultiplier` returns 0.96, so accumulated eggs decay ~4 %/night; under molt (0.15) they collapse ~85 % in one night. **Probe (seed 1, direct engine call):** a laying batch with `productUnits: 100`, 14 h light, 96 % shell went 100 → 96 → 92 → 88 → 84 → 80 over five night ticks. The intended mechanic — photoperiod and molt scale **new** production — is not implemented, and an agent that does not sell eggs every single day is penalized for good management.

**CF-10 (High, STILL OPEN) — pullets lay adult output during `rearing`.** The night pass changes batch phase but the livestock tick's `productUnitsPerHead` branch for non-dairy herds is just `animal.daily_product_units_per_head × discipline.yieldMultiplier × …` (`src/farmbench/engine/livestock-tick.ts:697-732`) with no `poultryCycle` check, no `layingHead` and no zero case. **Probe (seed 1):** a batch set day 2 hatched at day 23 (`phase: 'rearing'`, 95 chicks, 126 days from lay); after `place`, head rose 60 → 155 and `productUnits` rose 1,122 → 1,253.75 in one day. The 126-day rearing investment pays from day 1, collapsing the intended pullet-rearing economics.

**CF-13 (Medium, STILL OPEN) — calibrated baselines are re-exported, not used.** `SPECIES_LIFECYCLE_BASELINES`, `feedForGainKg`, `survivorsAfterDays` are re-exported from `src/farmbench/engine/livestock.ts:4-9` and documented as authoritative (`lat.md/livestock-systems.md#Nutrition and growth`), but the live broiler/layer paths still use local literals: `GROWTH_RATIO`, `START_WEIGHT_KG`, `CAP_WEIGHT_KG` at `src/farmbench/engine/livestock.ts:392-402` (passed into the tick at `:433-435`) and `src/farmbench/engine/livestock-tick.ts:215-217`. `poultry.ts` hard-codes 63/126-day windows (`:22-21`). No live caller of `feedForGainKg` / `survivorsAfterDays` exists in the poultry/livestock tick, so the documented FCR/mortality/grow-out numbers do not match the running simulation.

**CF-2 (Critical, FIXED).** All of the above now actually run at Night on a solo farm — v1's "none of this runs without a hired worker" finding is closed (`src/farmbench/engine/labor-system.ts:535-556`).

## Exact fixes

1. **CF-9:** remove the `productUnits` mutation from `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:421-432`). Persist `layMultiplier` on the active batch (reuse `layerLayMultiplier`, with molt forcing 0.15) and multiply the layer herd's daily `productUnitsPerHead` in `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:697-732`). Add a test asserting a positive, stable daily increment at 14 h light and no reset on `collect`.
2. **CF-10:** derive `layingHead` from batches whose phase is `laying` (using `batch.birdCount`) and pass `productUnitsPerHead = 0` for layer herds with no laying batch, while keeping total head (and feed/water demand) unchanged. Add a regression test that a day-1 placed 100-chick batch produces zero egg units before day 126.
3. **CF-13:** import `SPECIES_LIFECYCLE_BASELINES`, `feedForGainKg`, `survivorsAfterDays` into `livestock.ts`, `livestock-tick.ts` and `poultry.ts`; replace the local FCR/grow-out/mortality literals; add a test that the live broiler FCR equals the calibrated 1.8 and that a 63-day grow-out reaches the baseline market weight.
4. Keep the CF-2 owner-only Night wiring intact; add a regression that a placed day-1 batch is still `laying` by day 126+1 on an owner-only run.
