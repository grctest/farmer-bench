# Stage 1 - Identity and profile

The vertebrate is `vole`: host crops alfalfa/corn/soybean, peak day 30, spread 120,
vulnerable days 0-365, 0.05 damage per animal-day. The profile exists and the shared
constants exist; the observation caps are constants, not state-derived.

## Evidence matrix

| Gate | Public surface / symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `WILDLIFE_PROFILES.vole` | `src/farmbench/engine/wildlife.ts:65-74` | source-verified | Pass: id, name, crops, peakDay 30, spreadDays 120, vulnerable 0-365, damage 0.05 |
| Exposed | `MAX_WILDLIFE_DAMAGE_SHARE` | `src/farmbench/engine/wildlife.ts:154` | source-verified | Pass, but value is **0.18**, not the 0.4 asserted by the prompt |
| Exposed | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `src/farmbench/engine/wildlife.ts:157` | source-verified | Pass: `100_000` |
| Exposed | `WILDLIFE_CONTROLS.rodent_control` | `src/farmbench/engine/wildlife.ts:124-132` | source-verified | Pass: targets `vole`, 1,400 c/ac, 0.62 efficacy, 60 d, 0.002/day habituation |
| Exposed | observation caps | `src/farmbench/engine/wildlife.ts:139-148` | source-verified | `MAX_WILDLIFE_CONTROLS_PER_FIELD=4`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD=12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS=30` are **module constants**, not state-derived |
| Exposed | `WILDLIFE_IDS` order | `src/farmbench/engine/wildlife.ts:91-93` | source-verified | Stable insertion order used for RNG addressing |

## Trace

- Profile: `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (vole entry `:65-74`).
- Host-crop gate: `wildlifePressure` zeroes non-host species (`:219-222`).
- Shared constants: `#MAX_WILDLIFE_DAMAGE_SHARE` `:154`, `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` `:157`.
- Measures: `#MAX_WILDLIFE_CONTROLS_PER_FIELD` `:139`, `#MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` `:142`,
  `#WILDLIFE_OBSERVATION_MAX_AGE_DAYS` `:148`.

## Gate verdict

Exposed: **pass**. Reachable/Executed/etc: n/a for this stage. The prompt's constant
values (0.4 damage share, state-derived caps) do not match current source; see
`findings-and-fixes.md#WLD-VOLE-07`.
