# Stage 5 - Health and biosecurity: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Treatment/withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; sale gate before lamb/wool/cull-ewe settlement | source-verified |
| Copper withdrawal | 28-day copper withdrawal from `assessCopperPoisoning` (`livestock-nutrition.ts`) | source-verified |
| Disease | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (Night) | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | source-verified |
| Vet | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` settles the fee | source-verified |
| Pre-feed alert | `observe-alerts.ts` copper warning (prompt note SH-02 resolved) | source-verified |

## Findings

None new. Copper toxicity applies mortality, vet cost and withdrawal through one assessment so it cannot double-post.
