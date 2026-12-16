# Stage 3 - Ration and nutrition: the copper trap

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water; `manage_livestock` minerals | source-verified | pass |
| Reachable | `SPECIES_RATIONS.sheep` requires hay + sheep-mineral, silage substitute, `forbidden: ['mineral-mix']` | source-verified | pass |
| Executed | `evaluateRation` treats a forbidden SKU as incomplete even when all required lines are present | source-verified | pass |
| Effective | `src/farmbench/engine/livestock-nutrition.ts`: cattle mineral carries 160 mg Cu/kg, toxic at 50 mg/head, 28-day withdrawal, vet 5,000c + 750c/head; only sheep are copper-sensitive (`copperSpeciesTolerance`) | source-verified | pass |
| Observable | Pre-feed domain alert in `observe-alerts.ts` (prompt note SH-02 resolved) | historical / source symbol exists | partial |
| Settled | Copper dose stamps bounded history; vet cost posts through the ledger | source-verified (constants) / not re-probed (posting) | partial |

**Verdict.** Pass at source for the defining trap: cattle mineral is forbidden by the ration table itself and copper toxicity is species-gated to sheep.
