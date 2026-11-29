# Stage 5 — Health and biosecurity

**Verdict: mostly functional (source-verified); C-F3.** Treatment/withdrawal/disease/welfare live; colostrum enforced; dystocia response source-live but not runtime-probed.

| Claim | Evidence | Source |
|---|---|---|
| Treatment + withdrawal gate | source-verified | `livestock-health.ts:35,66`, sale gate |
| `advanceHerdDisease` / `herdWelfare` | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| Colostrum 2-day window / 2 L | source-verified | `livestock-nutrition.ts:28,406` (now-fixed) |
| `callVetLivestock` fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock` |
| Dystocia assist outcome | **not re-probed** | `livestock-husbandry.ts#dystociaAtCalving` (C-F3) |

Missed colostrum reduces calf health in source. No runtime probe.
