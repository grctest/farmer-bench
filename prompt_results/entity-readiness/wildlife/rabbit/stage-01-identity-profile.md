# Stage 1 - Identity and profile

Question: is `rabbit` one real published profile with the documented constants, exposed to the agent?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | one `rabbit` entry | `src/farmbench/engine/wildlife.ts:75-84` | source-verified | pass |
| Exposed | stable draw order | `src/farmbench/engine/wildlife.ts:91-93` | source-verified | pass |
| Exposed | scout/status surface | `src/farmbench/tools/registry/wildlife.ts:31-110,164-264` | source-verified | pass |
| Effective | aggregate cap | `src/farmbench/engine/wildlife.ts:150-154` (`MAX_WILDLIFE_DAMAGE_SHARE = 0.18`) | source-verified | pass |
| Effective | crop value | `src/farmbench/engine/wildlife.ts:156-157` (`WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000`) | source-verified | pass |
| Observable | record caps | `src/farmbench/engine/wildlife.ts:138-148` (4/12/30) | source-verified | constants, not state-derived |

## Trace

`WILDLIFE_PROFILES.rabbit` publishes `crops: ['alfalfa','soybean','wheat']`, `peakDay: 60`, `spreadDays: 110`, `vulnerableFromDay: 0`, `vulnerableToDay: 90`, `damagePerAnimalDay: 0.035`. The peak is inside the window. The prompt's expected cap 0.4, `0.25 + 0.75 x` formula, active days 0-45 and state-derived caps do not match source (0.18, triangular, 0-90, constants) - WLD-rabbit-L4.

## Verdict

Identity/profile: **fully functional**.
