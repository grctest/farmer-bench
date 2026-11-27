# Stage 5 — Health and biosecurity

**Verdict: Partially functional.** Treatments/withdrawals/quarantine are live; ASF/PRRS standstill and 30-day trace-back are **absent** from current source. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `advanceHerdDisease` pathogen pool = respiratory/enteric/mastitis/lameness (+ dairy HPAI only) | `src/farmbench/engine/livestock-disease.ts:14-39` | source-verified |
| No ASF/PRRS id in pathogen set | `livestock-disease.ts:14-39` (absence) | source-verified |
| `arrivalStandstill` is a movement-based standstill helper | `src/farmbench/engine/livestock-husbandry.ts` (`arrivalStandstill`), used in `saleGateForHerd` `livestock-cohorts.ts:1552-1564` | source-verified |
| Quarantine blocks sale; disease persists 14 days with severity decay | `livestock-disease.ts:170-233`; `livestock-cohorts.ts:1539-1547` | source-verified |
| `recordTreatment`/`withdrawalTicksRemaining`/`feedHazardHealthFactor` | `livestock-health.ts:35`, `:66`, `:149` | source-verified |
| No caller self-certification: `addVaccination` effects are persisted records | `livestock-disease.ts:237-265` | source-verified |

## Full trace

- **Public tool / exact schema.** Treat/treat-herd/vaccinate/quarantine tools; sale gate reads persisted disease/treatment/movement state.
- **Registration / availability.** Provider-visible husbandry tools.
- **Handler / engine mutation.** Disease infection sets `disease:{pathogen,severity,daysRemaining:14,quarantined:true}`; quarantine blocks every sale outlet; treatments gate withdrawals.
- **Scheduler/Night caller.** `advanceHerdDisease` runs at Night via `advanceHerdForTick`.
- **Persisted state + invariants.** `herd.disease`, `vaccinations`, `treatments`, movements; invariants bound dates/coverage.
- **Observation / alert.** Disease/quarantine and withdrawal alerts published with next tools.
- **Ledger / NAV.** Vet/treatment fees post once; withdrawn stock excluded from sale cash.
- **Exact source symbols.** `advanceHerdDisease` `livestock-disease.ts:151`; `herdQuarantined` `:146`; `saleGateForHerd` `livestock-cohorts.ts:1493`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **ASF 3-mile standstill / 30-day trace-back (SW-01, High):** no such pathogen, radius or 30-day lock exists; `arrivalStandstill` only computes movement-based days remaining. This is an advertised-capability-dead finding at source.
- **DON refusal:** `feedHazardHealthFactor` produces a real health factor at tick (`:1097`), not a cosmetic notice; "DON" is not a literal constant.
- **Bought-in quarantine:** no dedicated quarantine tool state beyond `disease.quarantined`; SW-06 (Medium).
