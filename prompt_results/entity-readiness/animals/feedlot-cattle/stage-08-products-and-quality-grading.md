# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); FF-F5.** Graded carcass at 210¢/lb from persisted weight/ration/health; no seeded cash comparison.

| Claim | Evidence | Source |
|---|---|---|
| `beefCarcassGrade` prime/choice/select/standard | source-verified | `livestock-processing.ts:209-243` |
| Grade from persisted truth, caller ignored | source-verified | `livestock-processing.ts`, `markets.ts#spotQuoteForLot` |
| Grade persisted on lot | source-verified | lot grade field |
| Higher grade earns more cash | **not proven** | FF-F5 (grade ladder + `grade-discounts.ts` are live) |

No runtime probe.
