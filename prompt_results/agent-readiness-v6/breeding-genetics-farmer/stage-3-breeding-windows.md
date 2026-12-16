# Stage 3 - Breeding windows (natural/AI, pregnancy check, parturition)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {action:'breed'|'pregnancy_check'|'parturition'}` via `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock`. |
| Reachable | pass | Requires a breedable herd; `src/farmbench/engine/livestock-breeding.ts#breedingReady` gates species, age and condition. |
| Executed | pass | Conception rolls are seeded (`breeding.conception` stream); costs post; a scheduled birth id is recorded. |
| Effective | pass | Gestation is advanced at Night by `#advanceHerdGestation`; birth creates offspring genetics through `writeHerdCalvingGenetics`. |
| Observable / recoverable | pass | Open/bred state and expected birth are visible; a failed conception leaves the herd open for retry. |
| Settled / durable | pass | Semen/tank costs post once; birth identity persists across the year boundary via the scheduled record. |
| Repeatable / economical | pass (technical) | Rebreeding after calving is supported by the rebreeding delay. |

## Trace

- Tools: `breed {method:'natural'|'ai'}`, `pregnancy_check`, `parturition`.
- Registration: `breedLivestock`.
- Handler: husbandry registry.
- Engine: `breedingReady`, `advanceHerdGestation`, `conceptionProbability`, `gestationLossProbability`, `thiConceptionPenalty` (current owners).
- Night caller: livestock tick.
- Persisted state/invariants: herd breeding fields, scheduled items.
- Observation/alert: herd status.
- Ledger/NAV: AI/semen cost debit.
- Exact symbols as above.

## Notes

No defect found in this stage. The embryo stamp read at calving is stage 4's defect.
