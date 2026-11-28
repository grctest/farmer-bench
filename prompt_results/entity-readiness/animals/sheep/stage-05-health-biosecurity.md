# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current High finding (copper alert fixed in stage 3).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordTreatment` persists care + withdrawal ticks | `engine/livestock-health.ts:35` | source-verified |
| `withdrawalTicksRemaining` blocks sale while active (incl. 28-day copper) | `livestock-health.ts:66`, `engine/livestock-cohorts.ts:678-710`, `livestock-nutrition.ts:75` | source-verified |
| `advanceHerdDisease` progresses disease | `engine/livestock-disease.ts:151` | source-verified |
| `herdWelfare` reflects condition | `engine/livestock-welfare.ts:88-133` | source-verified |
| `callVetLivestock` reachable and settles fee | `tools/livestock/registry-livestock-husbandry.ts:924` | source-verified |
| Copper overdose → toxicity → vet → mortality → withdrawal live | `engine/livestock-nutrition.ts:63-79`, `livestock-tick.ts:1086/:1097` | source-verified |

## Full trace

- **Public tool/schema:** `record_treatment`, `call_vet`, `assess_copper_risk`, `manage_livestock action=minerals`.
- **Registration/availability:** husbandry/follow-up tools; require an owned herd and optional vet certification.
- **Handler:** `recordTreatment` stamps scope + withdrawal; `advanceHerdDisease` rolls pathogen draws; copper dose path stamps `copper_toxicity`.
- **Engine mutation:** health, disease, mortality, withdrawal ticks, vet fee; sale gate refuses untreated/withdrawn head (`livestock-cohorts.ts:678-710`).
- **Scheduler/Night:** disease/health advanced in `advanceHerdForTick` via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `disease`, `healthPct`, `withdrawalTicksRemaining`, dose stamps; `state/invariants.ts:104`.
- **Observation/alert:** withdrawal/health alerts in `engine/observe-alerts.ts`; NEW copper pre-feed alert (`:1875-1895`).
- **Ledger/NAV:** vet fee posts once; dead/withdrawn head excluded from NAV (`engine/scoring.ts`).
- **Exact symbols:** `recordTreatment` `livestock-health.ts:35`; `withdrawalTicksRemaining` `:66`; `advanceHerdDisease` `livestock-disease.ts:151`; `callVetLivestock` `registry-livestock-husbandry.ts:924`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Treatment/withdrawal enforceable (pass). Unique copper path fully live (pass). Sale blocked during withdrawal across outlets (pass). FAMACHA/scrapie ids are mapped equivalents, not literal ids (SH-06, low).
