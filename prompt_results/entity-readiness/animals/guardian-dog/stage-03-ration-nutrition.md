# Stage 3 - Ration and nutrition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water | source-verified | pass |
| Reachable | No `SPECIES_RATIONS.guardian_dog` entry; `evaluateRation` returns a neutral complete result for an unknown species | source-verified | pass (fails safe) |
| Executed | Generic feed path handles a species with no ration table without minting feed | source-verified | pass |
| Effective | 0.5 kg cattle-grain and 4 L water per day (catalog) affect reserves; no growth curve exists | source-verified (absence) / catalog (amounts) | partial |
| Observable | `reserveQualityReport` | source-verified | pass |
| Settled | 0.5 kg/head/day manure baseline | source-verified | pass |

**Verdict.** Partial: the deliberate absence of ration/growth entries is handled safely (no crash, no starvation label).
