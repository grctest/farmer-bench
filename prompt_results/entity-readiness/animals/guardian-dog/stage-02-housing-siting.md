# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | housing assignment tools | source-verified | pass |
| Reachable | `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` - the brief's "no housing cap entry" premise is **refuted** | source-verified | pass |
| Executed | `checkHousingCapacity` handles the species like any other | source-verified | pass |
| Effective | Outdoor exposure reaches health/welfare through the herd tick | source-verified (chain) | partial |
| Observable | `herdHousingSeams` | source-verified | pass |
| Settled | Housing cost reaches Night | not re-probed | unproven |

**Verdict.** Partial by mechanism coverage, but the identity claim is a pass: there is a housing entry, and it is safely bounded at 4. This is a brief-level correction (GD-03), not a missing mechanism.
