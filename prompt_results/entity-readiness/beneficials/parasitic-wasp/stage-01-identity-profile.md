# Stage 1 - Identity and profile

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `BENEFICIAL_PROFILES.parasitic_wasp`: "Parasitic wasps", target `corn_rootworm`, efficacy 0.4, 2,600c/acre, 25 days | source-verified | pass |
| Reachable | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` active-only | source-verified | pass |
| Executed | `MIN_SUPPRESSION = 0.4` exported; floor = max(0.4, 0.6) = 0.6 for this profile | source-verified (arithmetic) | pass |
| Observable | `scout_field` publishes active releases | source-verified (symbol) | pass |
| Settled | Provisional provenance | source-verified (doc) | pass |

**Verdict.** Pass.
