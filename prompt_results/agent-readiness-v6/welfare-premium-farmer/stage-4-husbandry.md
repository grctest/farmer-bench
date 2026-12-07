# Stage 4 - Husbandry

Trace breeding, assisted birth, parturition/calving and routine procedures plus shearing. Verify
`dystociaAtCalving` at Night, `dystociaRisk` in immediate assistance, state-derived operator skill,
paid complications, shearing relief and the annual wool-clip guard.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock` breed/assist_birth/parturition; `husbandry_task task=shear`; routine procedures via `applyRoutineProcedure` (`src/farmbench/engine/routine-husbandry.ts:213`). |
| Reachable | Pass | Species and skill gates (`routine-husbandry.ts:233-244`). |
| Executed | Pass | Procedure records, complications and treatment persisted (`routine-husbandry.ts:245-360`). |
| Effective | Pass | `dystociaAtCalving` at Night and `dystociaRisk` for immediate assistance (`src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-ration.ts:609`); `shearReliefActive` and `shearingYield` feed flystrike relief and wool product. |
| Observable | Pass | Complication flag and notice; procedure history in welfare `procedureScore` (`livestock-welfare.ts:198-207`). |
| Settled | Pass | Balanced veterinary cost + complication cost (`routine-husbandry.ts:302-329`); wool to stores. |
| Repeatable | Pass | Sequence-based unique IDs and 20-record cap (`routine-husbandry.ts:245-258`); annual shear guard (`animal-care.ts:628-631`). |

## Trace

- Tool/schema: `manage_livestock` husbandry actions; `husbandry_task`.
- Handler: `registry-livestock-husbandry.ts`, `applyRoutineProcedure`.
- Engine mutation: `herd.procedures`, `procedureSequence`, treatments, health.
- Scheduler/Night caller: `dystociaAtCalving` in `advanceReproductionNight` (`labor-system.ts:499`).
- Persisted state/invariants: procedures cap/bounds (`invariants-extra.ts:555-566`).
- Observation/alert: calving-risk alerts.
- Ledger/NAV: veterinary debits.
- Source symbols: `applyRoutineProcedure` `src/farmbench/engine/routine-husbandry.ts:213`,
  `shearReliefActive` `src/farmbench/engine/livestock-husbandry.ts`,
  `dystociaRisk` `src/farmbench/engine/livestock-ration.ts:609`.
- Evidence class: source-verified.

## Notes

Immediate and Night paths use distinct functions with sequence-derived seeds
(`routine-husbandry.ts:266-272`), so a procedure is not double-credited within a tick; the welfare
`procedureScore` reads the persisted records, not a caller label.
