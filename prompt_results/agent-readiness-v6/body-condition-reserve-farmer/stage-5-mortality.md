# Stage 5 — Mortality

Trace shortage mortality from Night sufficiency through head loss, movement
records, cash/asset value and sale eligibility; verify timely top-ups avert it.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Mortality shows as head changes + movement records |
| Reachable | Pass (source) | Runs every Night |
| Executed | Pass (source) | `dailyMortality` (`livestock-reserves.ts:196`), `settleMortality` (`livestock-tick-helpers.ts`) |
| Effective | Pass (source) | Shortfall → head loss; top-ups raise sufficiency |
| Observable/recoverable | Pass (source) | Movement records, withdrawal/sale eligibility flags |
| Settled/durable | Pass (source) | Head and value removed once |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** Reads via `get_herd_status`/`get_livestock_movements`.
- **Handler.** `advanceHerdForTick` (`livestock-tick.ts`) → `herdSufficiency`
  (`livestock-tick-helpers.ts`) → `dailyMortality` → `settleMortality`.
- **Engine mutation.** Head loss, health/condition update, movement record.
- **Scheduler/Night caller.** `updateLivestock` via `createLivestockSystem`
  (`livestock.ts`), assembled in `createStandardSystems` (`systems.ts:194`).
- **Persisted state/invariants.** `assertLivestock`
  (`state/invariants-livestock.ts`).
- **Observation/alert.** `HERD_ATTRITION` maps to `get_herd_status`
  (`observe-alerts.ts:3318`).
- **Ledger/NAV.** Dead head removes asset value in NAV.
- **Source symbols.** `dailyMortality`, `settleMortality`, `herdSufficiency`,
  `advanceHerdForTick`.
- **Evidence class.** source-verified.

## Notes

Top-ups change usable reserves, which feed `herdSufficiency` on the next tick, so
timely intervention is causally upstream of mortality. Stage verdict:
**implemented, runtime not re-probed.**
