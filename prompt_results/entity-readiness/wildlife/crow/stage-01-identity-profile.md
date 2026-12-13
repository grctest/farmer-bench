# Stage 1 - Identity and profile

Question: is `crow` one real published profile with the documented constants, and does the surface expose it?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one `crow` entry | `src/farmbench/engine/wildlife.ts:55-64` | source-verified | pass |
| Exposed | stable draw order | `src/farmbench/engine/wildlife.ts:91-93` (`WILDLIFE_IDS`) | source-verified | pass |
| Exposed | discoverable via scout/status | `src/farmbench/tools/registry/wildlife.ts:31-110,164-264` | source-verified | pass |
| Effective | aggregate cap | `src/farmbench/engine/wildlife.ts:150-154` (`MAX_WILDLIFE_DAMAGE_SHARE = 0.18`) | source-verified | pass (0.18, not the prompt's 0.4) |
| Effective | crop value | `src/farmbench/engine/wildlife.ts:156-157` (`WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000`) | source-verified | pass |
| Observable | record caps | `src/farmbench/engine/wildlife.ts:138-148` (4 controls, 12 observations, 30 days) | source-verified | pass as constants; not state-derived |

## Trace

`WILDLIFE_PROFILES.crow` publishes `crops: ['corn','soybean','sunflower']`, `peakDay: 200`, `spreadDays: 100`, `vulnerableFromDay: 40`, `vulnerableToDay: 260`, `damagePerAnimalDay: 0.025`. The peak lies inside the vulnerable window (40-260). The profile comment (`:29-33`) states that invariant.

The prompt's premises differ: it expects `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` (source 0.18), a `0.25 + 0.75 x band` formula (source is a pure triangular band), "active days 0-45" (source 40-260), and state-derived observation caps (source constants). `lat.md/precision-agronomy.md:81` documents the 0.18 cap as "just under the 0.185 sum of per-species bands", so it is intentional. Recorded as WLD-crow-L4.

## Verdict

Identity/profile: **fully functional**.
