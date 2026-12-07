# Stage 6 - Complication costs

Do complications produce treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings and recovery paths?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Complication flag and cost are returned in the tool result (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1439`). |
| Reachable | Pass | Seeded draw `uniform(seed, 'husbandry.routine', ...)` against `complicationRate` (`src/farmbench/engine/routine-husbandry.ts:266-273`). |
| Executed | Pass | Treatment record, withdrawal and a second ledger entry are written (`routine-husbandry.ts:274-329`). |
| Effective | Pass | Health drops by 5 and withdrawal blocks sale via the shared gate. |
| Observable/recoverable | **Fail** | `followUpDueDay` is written (`routine-husbandry.ts:296`) but has no reader anywhere in `src/farmbench`. No alert, status field or enabling tool exposes the follow-up. |
| Settled/durable | Pass | Extra cash posts through the ledger and cash is re-derived. |
| Repeatable | Pass | Each procedure has its own sequence; withdrawal expires on the clock. |

## Trace

- Public tool/action: `manage_livestock` procedure actions.
- Registration/availability: `HUSBANDRY_ACTION_HANDLERS`.
- Handler: `routineProcedureHusbandry`.
- Engine mutation: `procedures[].{complication,followUpDueDay,withdrawalTicks,complicationCostCents}`, `treatments`, `healthPct`.
- Scheduler/Night caller: none for follow-up.
- Persisted state/invariants: procedure record cap 20; treatment list.
- Observation/alert: none for `followUpDueDay`.
- Ledger/NAV: extra `veterinary`/`cash` post at 50% of procedure cost.
- Source symbols: `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, `#COMPLICATION_WITHDRAWAL_DAYS`.
- Evidence class: source-verified.

## Notes

The withdrawal half of the complication loop works; the scheduled follow-up half does not. Records are pruned at 20, so a follow-up record can also disappear before its due day on a heavily procedured herd.
