# Stage 5 — Health and biosecurity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Real health state + `recordTreatment` for working dog | `engine/livestock-health.ts:35` | source-verified |
| Sick/dead dog stops contributing predation control | `predation.ts:268-290/:406-413` | source-verified |
| No caller can declare a dog healthy to bypass the seam | `assignedGuardianReduction` reads herd health/head (`predation.ts:280-290`) | source-verified |
| No breeding/gestation state for this species | `livestock-breeding.ts:36` (no `guardian_dog` key) | source-verified |

## Full trace

- **Public tool/schema:** `record_treatment`, `call_vet`, `get_herd_status`.
- **Registration/availability:** treatment tools require owned herd; no callers can forge health label.
- **Handler:** `recordTreatment` stamps care/withdrawal; `assignedGuardianReduction` reads persisted dog health/head/walk.
- **Engine mutation:** health, disease, mortality reduce protective effect.
- **Scheduler/Night:** health advanced nightly via `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** health/disease stamps; `state/invariants.ts:104`.
- **Observation/alert:** health alerts in `observe-alerts.ts`.
- **Ledger/NAV:** treatment/vet fee posts once; no sale receivable.
- **Exact symbols:** `recordTreatment` `livestock-health.ts:35`; `advanceHerdDisease` `livestock-disease.ts:151`; `assignedGuardianReduction` `predation.ts:268`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Treatment/health real and consequential (pass). No forged health bypass (pass). No reproduction path (pass). Vaccination/health chores persist (pass at source).
