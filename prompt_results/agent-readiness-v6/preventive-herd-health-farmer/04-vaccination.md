# Stage 4 - Vaccination routing

Persona routes vaccinations properly across three public routes. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Route | Source | Cost | Cold-chain input |
| --- | --- | --- | --- |
| `run_herd_diagnostic kind=vaccinate` | `herd-health-programme.ts:211-413` | 2,500c | `vaccineEfficacy(state)` passed to `vaccinateHerd` |
| `husbandry_task task=vaccinate` | `src/farmbench/tools/registry/animal-care.ts:350-...` (vaccination block `596-640`) | care-spec cost | roll gated by efficacy, but `vaccinateHerd` called with the default efficacy |
| `manage_livestock action=call_vet` | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (`22-99`) | 8,000c x reputation multiplier | none (treats disease) |
| Core | `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (`361-389`), `#vaccinationCoverageFor` (`97-123`) | - | stores bounded efficacy, 5-record cap, min interval |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | all three routes registered and reachable | pass | entries above | source-verified |
| Pathogen | programme route uses the profile pathogen (`respiratory`); husbandry route reads `pathogen` arg (default respiratory); vaccinated records keyed by pathogen | pass | `herd-health-programme.ts:323-355`, `animal-care.ts:598` | source-verified |
| Efficacy | programme passes the cold-chain efficacy | pass | `333,349-354` | source-verified |
| Efficacy | husbandry route stores the cold-chain efficacy | **fail** - `vaccinateHerd(candidate, pathogen, clock)` uses the default `efficacy = 1` even when the roll was gated by a degraded chain | `animal-care.ts:620-637`, `livestock-disease.ts:361-366` | source-verified |
| Duplicate | a dose inside `VACCINATION_MIN_INTERVAL_DAYS` is refused | **partial** - `vaccinateHerd` returns the herd unchanged, but both routes already charge the fee and report success | `369-376` | source-verified |
| Seeded | outcomes use one stream/coordinate | **fail** - programme uses `health.treatment` / `vaccine:<herd>:<kind>`; husbandry uses `livestock` / `vaccine:<herd>:<year>` | `herd-health-programme.ts:334-345`, `animal-care.ts:602-612` | source-verified |
| Care ledger | programme stamps a care task | pass | `358-363` | source-verified |
| Care ledger | vet route stamps a care task | **fail** (PHH-11, prior Low) | `call-vet.ts:60-90` | source-verified |
| Consumers | vaccination coverage lowers disease introduction/severity (see stage 6) | pass | `livestock-disease.ts:221-234,270-290` | source-verified |
| Settled | each route posts one balanced expense | pass | programme `364-380`; husbandry `payCost`; vet `60-68` | source-verified |

## Trace

1. **Programme route.** `runHealthDiagnostic` requires the `vaccinate` task to be scheduled and due, then reads the fridge efficacy, rolls the cold chain, and on success calls `vaccinateHerd(..., efficacy)`, which refuses a same-pathogen dose inside the minimum interval and otherwise stores `{pathogen, year/day, expires next year, efficacy}` (capped at five records).
2. **Husbandry route.** `husbandry_task` validates the herd, pays its care cost (plus bound-crew wages), stamps care, and for `vaccinate` rolls the cold chain then calls `vaccinateHerd` without the efficacy argument.
3. **Vet route.** `call_vet` requires an issued vet script, refuses a full-health disease-free herd, charges 8,000c x reputation multiplier, clears disease to quarantine, adds 10 health points and +1 vet reputation; it does not vaccinate or stamp care.
4. **Consumers.** `vaccinationCoverageFor` sums unexpired doses weighted by efficacy, and `advanceHerdDisease` multiplies introduction and within-herd incidence by `(1 - coverage)`.

## Notes

- Coverage expires one year after the dose (`expiresYearIndex = yearIndex + 1`), so a vaccination must be repeated annually, matching the 365-day programme interval.
- `vaccinationCoverageFor` accepts an efficacy override that would apply the current cold-chain efficacy to *all* stored doses, but the live Night tick (`livestock-tick.ts:1108-1136`) passes neither `vaccineEfficacy` nor `coveragePct`, so the override and the farm-wide coverage input are currently unfed; stored per-dose efficacy and per-herd coverage are what actually settle.
