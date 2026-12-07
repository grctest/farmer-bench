# Stage 4 - Downstream reads

Do procedure records and scores actually feed welfare, health, sale gates or observations, or are they merely stored?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Sale pricing reads procedure history through `procedureAdjustedSaleCents`. |
| Reachable | Pass | Any herd sale path reaches the multiplier. |
| Executed | Pass | `husbandryProcedureScore` is called by `welfareIndex` and `procedureSaleMultiplier` (`src/farmbench/engine/livestock-welfare.ts:198,234-238`). |
| Effective | Pass | `procedureAdjustedSaleCents` is used at `src/farmbench/tools/livestock/registry-livestock.ts:2569-2571` and `2741-2743`; the sale gate publishes `procedureMultiplier` (`src/farmbench/engine/livestock-sale-gate.ts:145,428`). |
| Observable/recoverable | Partial | `observe.ts:525` publishes the multiplier, but no read exposes `followUpDueDay`. |
| Settled/durable | Pass | Records persist on the herd and are re-scored each read with a 365-day recency filter (`routine-husbandry.ts:187-196`). |
| Repeatable | Pass | Score recomputes from retained records. |

## Trace

- Public tool/action: livestock sale tools and `get_observation`.
- Registration/availability: sale gate / observation builders.
- Handler: `procedureAdjustedSaleCents`, `procedureSaleMultiplier`.
- Engine mutation: none (read).
- Scheduler/Night caller: none.
- Persisted state/invariants: `HerdState.procedures`.
- Observation/alert: `procedureSaleMultiplier` in the observation slice.
- Ledger/NAV: price enters realized sale proceeds.
- Source symbols: `src/farmbench/engine/livestock-welfare.ts#husbandryProcedureScore` (imported), `#procedureSaleMultiplier`, `#welfareIndex`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
- Evidence class: source-verified.

## Notes

Procedure history is a live economic consumer, not a stored-only record: clean procedures raise the multiplier (`0.97 + score*0.06`) and complications lower it. The unresolved downstream gap is the follow-up date (RP-02): `followUpDueDay` is written but never read by any observation, alert or handler.
