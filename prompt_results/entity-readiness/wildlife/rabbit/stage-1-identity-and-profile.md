# Stage 1 - Identity and profile

The vertebrate is `rabbit`: host crops alfalfa/soybean/wheat, peak day 60, spread 110,
vulnerable days 0-90, 0.035 damage per animal-day. The profile and shared constants
exist; the observation caps are constants, not state-derived.

## Evidence matrix

| Gate | Public surface / symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `WILDLIFE_PROFILES.rabbit` | `src/farmbench/engine/wildlife.ts:75-84` | source-verified | id, name, crops, peakDay 60, spreadDays 110, vulnerable 0-90, damage 0.035 |
| Exposed | `MAX_WILDLIFE_DAMAGE_SHARE` | `src/farmbench/engine/wildlife.ts:154` | source-verified | Pass, but value is **0.18**, not the 0.4 asserted by the prompt |
| Exposed | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` | `src/farmbench/engine/wildlife.ts:157` | source-verified | Pass: `100_000` |
| Exposed | `WILDLIFE_CONTROLS.repellent` | `src/farmbench/engine/wildlife.ts:115-123` | source-verified | The only control targeting rabbit: 900 c/ac, 0.38 efficacy, 30 d, 0.009/day habituation |
| Exposed | observation caps | `src/farmbench/engine/wildlife.ts:139-148` | source-verified | 4 controls, 12 observations, 30-day max age are module constants |
| Exposed | `WILDLIFE_IDS` order | `src/farmbench/engine/wildlife.ts:91-93` | source-verified | Stable insertion order for RNG addressing |

## Trace

- Profile: `#WILDLIFE_PROFILES` rabbit entry `:75-84`.
- Host-crop gate: `wildlifePressure` zeroes non-host species (`:219-222`).
- The 0-90 vulnerable window is enforced separately by `wildlifeVulnerableOnDay`
  (`:488-500`), so even though the seasonal band extends to day 169, damage stops at 90.
- Shared values: `#MAX_WILDLIFE_DAMAGE_SHARE` `:154`,
  `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` `:157`.

## Gate verdict

Exposed: **pass**. Prompt constant/cap premises are stale (`WLD-RABBIT-07`).
