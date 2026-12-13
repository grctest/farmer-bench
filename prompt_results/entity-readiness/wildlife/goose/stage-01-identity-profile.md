# Stage 1 - Identity and profile

Question: is `goose` one real, published vertebrate profile with the documented constants, and is the observation surface state-derived?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | `goose` is one entry in `WILDLIFE_PROFILES` | `src/farmbench/engine/wildlife.ts:45-54` (`WILDLIFE_PROFILES.goose`) | source-verified | pass |
| Exposed | stable id order addresses draws deterministically | `src/farmbench/engine/wildlife.ts:91-93` (`WILDLIFE_IDS`) | source-verified | pass |
| Exposed | profile is discoverable through the scouting/status surface | `src/farmbench/tools/registry/wildlife.ts:31-110` (`scout_wildlife`), `:164-264` (`get_wildlife_status`) | source-verified | pass |
| Effective | aggregate damage share is capped | `src/farmbench/engine/wildlife.ts:150-154` (`MAX_WILDLIFE_DAMAGE_SHARE = 0.18`) | source-verified | pass (see note) |
| Effective | provisional crop value is published | `src/farmbench/engine/wildlife.ts:156-157` (`WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000`) | source-verified | pass |
| Observable | retained observation caps | `src/farmbench/engine/wildlife.ts:138-148` (`MAX_WILDLIFE_CONTROLS_PER_FIELD = 4`, `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12`, `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`) | source-verified | pass as constants; **not state-derived** |
| Valid | id guards name only published values | `src/farmbench/engine/wildlife.ts:159-167` (`isWildlifeId`, `isWildlifeControlId`) | source-verified | pass |

## Trace

`WILDLIFE_PROFILES.goose` publishes `crops: ['corn','soybean','wheat']`, `peakDay: 120`, `spreadDays: 90`, `vulnerableFromDay: 0`, `vulnerableToDay: 150`, `damagePerAnimalDay: 0.03`. The profile comment (`:29-33`) states the invariant that the vulnerable run-day window must contain the seasonal peak; 0-150 contains day 120. `WILDLIFE_IDS` is `Object.keys` of the profile record, so the draw order is the declaration order and is stable across processes.

The prompt's premises differ from source on three numbers: it expects `MAX_WILDLIFE_DAMAGE_SHARE = 0.4` (source 0.18), a `0.25 + 0.75 x band` seasonal formula (source has no 0.25 baseline), and active days 0-45 (source 0-150). These are recorded as prompt premise drift in `findings-and-fixes.md` (WLD-goose-L4). `lat.md/precision-agronomy.md:81` documents the 0.18 cap as "just under the 0.185 sum of per-species bands", so the source value is internally consistent and intentional.

## Verdict

Identity/profile: **fully functional**. Observation caps are fixed module constants, not state-derived as the prompt claims.
