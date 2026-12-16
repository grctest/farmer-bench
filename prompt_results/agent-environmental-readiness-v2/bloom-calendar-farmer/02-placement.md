# Stage 2 - Placement

## What works (source-verified)

- `manage_bees place` moves hives, and `bloomBonusForField` returns a 1.25 nectar multiplier when the field's crop is in `BLOOM_CROPS` with a stand at flowering/grain-fill (or stage unknown), and a dearth multiplier otherwise.
- The colony tick multiplies the bloom bonus into nectar flow (`updateColony` lines 1258-1306), so placing beside an anthesis crop raises the baseline.
- `BLOOM_CROPS` is exactly `canola, sunflower, pumpkin, potato, alfalfa, cover_mix` - all real catalog crops, each with a flowering stage.
- Siting quality, geography forage and move stress are priced.

## Gaps for an agent

- A placed hive has no readout telling which field's bloom currently multiplies it - the agent must infer the linkage (Low).
- `BLOOM_CROPS` excludes corn, soybean and small grains (wind-pollinated, correct) but includes potato (weak nectar source); the list is a modelling choice, not a bug (Low).

## Verdict

**Reachable and functional**: bloom-adjacent placement raises the nectar baseline.
