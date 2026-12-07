# Stage 5 - Pathogen risk

Does disposal method and hygiene feed disease introduction, and is deadstock sale rejected with recovery?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `predationIntroductionMultiplier` and `DISPOSAL_METHODS` are exported (`src/farmbench/engine/predation.ts:134,420,834`). |
| Reachable | Pass | Consumed by `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`). |
| Executed | Pass | Method factor multiplies the annual disease risk. |
| Effective | Pass | Compost/render/bury carry distinct disease factors; barn hygiene feeds the same multiplier. |
| Observable/recoverable | Pass | Disease state and quarantine surface through herd status; deadstock sale is refused by the sale gate (`src/farmbench/engine/livestock-sale-gate.ts:614`). |
| Settled/durable | Pass | Disease persists on the herd. |
| Repeatable | Pass | Annual hazard converted to nightly draw. |

## Trace

- Public tool/action: `manage_predation` dispose/hygiene; husbandry dispose.
- Registration/availability: predation group.
- Handler: `chooseDisposalMethod`, `checkBarnHygiene`.
- Engine mutation: herd `disease`, hygiene counters.
- Scheduler/Night caller: `advancePredationNight`, `advanceHerdDisease`.
- Persisted state/invariants: herd disease seam; `assertPredationState`.
- Observation/alert: predation alerts; sale gate deadstock reason.
- Ledger/NAV: none for the multiplier itself.
- Source symbols: `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`.
- Evidence class: source-verified.

## Notes

The compounding outbreak writes `DISPOSAL_COMPOUND_PATHOGEN` (`enteric`) directly with `quarantined: false` (`livestock-husbandry.ts:1747-1763`), so it is a sickness but not a movement quarantine; that matches the documented intent ("sick, not quarantined").
