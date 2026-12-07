# Stage 6 — Recovery

Trace reserve rebuilding, winter top-up, `manage_forage action=budget|status`,
cover-day alerts and condition rebound after intervention.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_forage` (`registry-work-order-forage.ts:38`) |
| Reachable | Pass (source) | Forage plan + budget args |
| Executed | Pass (source) | `setForageBudget` (`forage.ts`, handler at `registry-work-order-forage.ts:239`) |
| Effective | Pass (source) | Budget reaches real feed allocation; `topUpWinterReserve` (`livestock-nutrition.ts`) |
| Observable/recoverable | Pass (source) | `forageAlerts` (`registry-work-order-forage.ts:347`), `forageCoverDays` |
| Settled/durable | Pass (source) | Budget persisted; `advanceForageNight` runs |
| Repeatable/economical | Not re-probed | Winter top-up cost not measured |

## Trace

- **Tool/schema.** `manage_forage` actions `budget|status`; args read by the
  handler (`registry-work-order-forage.ts:239-347`).
- **Handler.** `setForageBudget` (`from forage.ts`) and status via
  `forageAlerts`/`forageCoverDays`.
- **Engine mutation.** Forage allocation/budget persisted and advanced at Night.
- **Scheduler/Night caller.** `advanceForageNight` (`forage.ts`).
- **Persisted state/invariants.** `assertForageState`
  (`state/invariants-extra.ts`).
- **Observation/alert.** Forage alerts with cover days.
- **Ledger/NAV.** Forage cost through the ledger; stored forage valued in NAV.
- **Source symbols.** `setForageBudget`, `forageCoverDays`, `forageAlerts`,
  `advanceForageNight`, `topUpWinterReserve`.
- **Evidence class.** source-verified.

## Notes

The budget intent reaches real feed and alerts (handler calls `setForageBudget`
and reads `forageAlerts`). Condition rebound after intervention follows from the
Night condition update. Stage verdict: **implemented, runtime not re-probed.**
