# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | housing tools in `src/farmbench/tools/registry/housing.ts#housingToolEntries` | source-verified | pass |
| Reachable | `checkHousingCapacity` enforces `capacityHead` | source-verified | pass |
| Executed | `HOUSING_GUIDE_MATRIX` rows are read by housing and welfare code | source-verified | pass |
| Effective | Broilers get no range egg premium - the `eggPremiumMultiplier` field is egg-specific, so a broiler claim on it would be drift | source-verified | pass |
| Observable | `herdHousingSeams` publishes shelter, heating and fox exposure | source-verified | pass |
| Settled | Housing cost / welfare reach the Night tick | not re-probed | unproven |

**Findings.** Brooder warmth is not a first-class housing kind at source; brooder checks are a `SPECIES_CHORES` task (`check_brooder`, 900c/7 days, health +2) in `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, and the brooder temperature record expires after the interval in `advanceSpeciesChoresNight`. That is a real but chore-mediated brooder state, not a physical brooder structure.

**Verdict.** Partial: capacity and welfare are enforced; the brooder/wet-bed consequences were not re-probed.
