# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Disease, treatment, quarantine, copper toxicity and welfare are live and gate sales. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordTreatment` persists group/per-head courses | `src/farmbench/engine/livestock-health.ts:35-63` | source-verified |
| `withdrawalTicksRemaining` + sale gate | `livestock-health.ts:66-74`, `:92-136` | source-verified |
| `advanceHerdDisease` progresses/quarantines, dairy HPAI hold | `src/farmbench/engine/livestock-disease.ts:151-234` | source-verified |
| `herdWelfare` derives condition/health/housing/care | `src/farmbench/engine/livestock-welfare.ts:88-219` | source-verified |
| Vet care reachable (`call_vet`) | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:924`, `:1659` | source-verified |
| Unified sale gate: withdrawal/quarantine/standstill/deadstock | `src/farmbench/engine/livestock-cohorts.ts:1493-1639` (`saleGateForHerd`) | source-verified |

## Full trace

- **Public tool / exact schema.** Husbandry `call_vet`, treat, deworm and scraping-ID tools in `registry-livestock-husbandry.ts`; sale through `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:274`).
- **Registration / availability.** Provider-visible husbandry domain; sale gating is applied from several tool callers (`registry-livestock.ts:1265`, `registry-livestock-sales.ts:319`, `registry/animal-care.ts:1110`).
- **Handler / engine mutation.** Treatments stored with `withdrawalTicks`; disease decay/quarantine at Night; welfare recomputed from persisted housing, health, care and procedures.
- **Scheduler/Night caller.** `advanceHerdDisease` runs at Night; `advanceHerdForTick` calls husbandry/ration health paths.
- **Persisted state + invariants.** `herd.disease`, `herd.treatments`, per-head `withdrawalUntil*`; invariants bound enum and dates.
- **Observation / alert.** `buildObservation` publishes health, disease, treatment and welfare; `predationAlerts` and species-chore alerts expose next tools.
- **Ledger / NAV settlement.** `call_vet` posts a fee; welfare premium affects price multiplier (`livestock-welfare.ts:69-85`).
- **Exact source symbols.** `recordTreatment` `livestock-health.ts:35`; `withdrawalTicksRemaining` `:66`; `advanceHerdDisease` `livestock-disease.ts:151`; `herdWelfare` `livestock-welfare.ts:88`; `callVetLivestock` `registry-livestock-husbandry.ts:924`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Copper path is fully live (stage 3); 28-day withdrawal is enforced at both group and per-head gates. Pass.
- "FAMACHA drenching / scrapie tagging" appear as husbandry procedures/species chores (`SPECIES_CHORES.parasite_check`, `CARE_TASK_SPECS.deworm`), not literal FAMACHA/scrapie symbols — SH-06 (Low, terminology drift).
- 0.15/0.4 strike figures are not literal live constants; relief seam is real (stage 4).
