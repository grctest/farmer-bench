# Stage 6 - Lifecycle timing: none by design

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | no reproduction/breeding entry for `guardian_dog` | source-verified (`BREEDING_WINDOWS` has no dog key) | pass |
| Reachable | `SPECIES_GROWTH_CURVES` has no dog entry; calibrated baseline has `daysToMarket: 0` | source-verified | pass |
| Executed | Breeding action for a dog is refused by the species gate | source-verified (window lookup) | pass |
| Effective | The dog is bought as a working adult and remains one until death/removal | source-verified | pass |
| Observable | Herd status shows no growth stage for dogs | source-verified (curve absence) | pass |
| Settled | No litter/weaning state can be minted | source-verified | pass |

**Verdict.** Pass: the absence is intentional and fails safely rather than creating state.
