# Stage 5 — Health and biosecurity

**Verdict: mostly functional (source-verified); L-F1.** Treatments, withdrawal, disease and welfare are live; natural HPAI is absent.

| Claim | Evidence | Source |
|---|---|---|
| `recordTreatment` / `withdrawalTicksRemaining` | source-verified | `livestock-health.ts:35,66`, sale gate |
| `advanceHerdDisease` / `herdWelfare` | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| `callVetLivestock` reachable, fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock`, ledger |
| HPAI depopulation/zone/indemnity | **partial** | `livestock-disease.ts:27,35-38` (dairy only), `livestock-reportable.ts:134-137` — operator-ordered only (L-F1) |

A reported HPAI event does apply the 6.2-mile zone and once-only indemnity, but a flock cannot contract it naturally. No runtime probe.
