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

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
