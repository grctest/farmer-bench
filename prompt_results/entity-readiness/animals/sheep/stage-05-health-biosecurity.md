# Stage 5 — Health and biosecurity

**Verdict: fully functional (source-verified).** FAMACHA-equivalent parasite checks, scrapie tagging, 28-day copper withdrawal, disease/welfare and vet fee are live.

| Claim | Evidence | Source |
|---|---|---|
| Treatment + 28-day copper withdrawal | source-verified | `livestock-health.ts:35,66`, copper constants |
| Copper overdose chain (vet 5000+750/head, ≤20% death, 28 d) | source-verified | `livestock-nutrition.ts:63-79`, tick/tool callers |
| `advanceHerdDisease` / `herdWelfare` | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| `callVetLivestock` fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock` |
| FAMACHA/scrapie literal ids | **terminology gap** | SH-06 (`parasite_check`, `tag_id` live) |

No runtime probe.
