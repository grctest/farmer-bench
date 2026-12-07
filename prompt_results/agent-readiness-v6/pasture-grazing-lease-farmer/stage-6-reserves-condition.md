# Stage 6 — Reserves and condition

Persona question: does grazed feed reach feed sufficiency, reserve cover, condition and winter stored-forage fallback without double counting pasture intake?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | reserve/condition helpers in `livestock-reserves.ts` |
| Reachable | Pass | herd and stored forage state persisted |
| Executed | Pass (source-verified) | `advanceHerdForTick` calls reserve allocation and condition drift |
| Effective | Pass (source-verified) | coverage days and sequential shares consume persisted reserves |
| Observable/recoverable | Pass | reserve coverage readout |
| Settled/durable | Partial | persisted; year boundary not probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** read through herd/status; engine path.
- **Registration/availability:** n/a.
- **Handler/engine:** `reserveCoverageDays` (`livestock-reserves.ts:274`), `reserveCoverageDaysForHerd` (`:288`), `allocateSequentialShares` (`:548`, alias of `allocateProportionalShares`), `conditionDrift` (`:138`).
- **Scheduler/Night caller:** livestock tick (`advanceHerdForTick`, `livestock-tick.ts:729`).
- **Persisted state/invariants:** reserves, condition score, mortality state.
- **Observation/alert:** reserve and condition status; mortality notices from the tick.
- **Ledger/NAV:** herd valuation through scoring.
- **Source symbols:** `reserveCoverageDays`, `allocateSequentialShares`, `conditionDrift`, `pastureIntake`.
- **Evidence class:** source-verified.

## Notes

`pastureIntake` returns `pastureFeedKgPerHead` derived from total kg taken across fields divided by head (`livestock-tick-helpers.ts:163`), so the pasture contribution is a single computed quantity rather than a field-by-field sum added twice. Winter fallback uses stored forage in the tick; no double count was observed in source, but only a run could prove the totals.
