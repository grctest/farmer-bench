# Stage 2 — Scoring

Trace body-condition derivation and bounded history per species/detail level;
verify the trend starts from real scores and updates on Night.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `conditionScore`, `conditionScoreHistory` in `get_herd_status` |
| Reachable | Pass (source) | Computed in `herdStatus` (`foundation.ts:401-403`) |
| Executed | Pass (source) | `bodyConditionScore` (`livestock-depth.ts:18`), `conditionScoreFromHealth` (`livestock-reserves.ts:126`) |
| Effective | Pass (source) | Weight-based for detailed herds, health-derived otherwise (`livestock-tick-helpers.ts:287-288`) |
| Observable/recoverable | Pass (source) | `bcsTrend` (`livestock-depth.ts:44`) over history |
| Settled/durable | Partial | History bounded/persisted via `conditionScoreHistory` (`livestock-tick.ts:1697-1703`) |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** `get_herd_status` detail levels; `track_condition` toggles.
- **Handler.** `herdStatus` uses `herd.conditionScore ?? conditionScoreFromHealth`.
- **Engine mutation.** Night tick recomputes condition and appends history
  (`advanceHerdForTick`, `livestock-tick.ts` around 1697).
- **Scheduler/Night caller.** Livestock system (`createLivestockSystem`,
  `livestock.ts`, in `createStandardSystems`).
- **Persisted state/invariants.** `conditionScoreHistory` on the herd.
- **Observation/alert.** `careStatus` basis includes `conditionScoreHistory`
  (`care.ts:263-269`).
- **Ledger/NAV.** No direct settlement.
- **Source symbols.** `bodyConditionScore` (`livestock-depth.ts:18`), `bcsTrend`
  (44), `conditionScoreFromHealth` (`livestock-reserves.ts:126`),
  `herdSufficiency` (`livestock-tick-helpers.ts`).
- **Evidence class.** source-verified.

## Notes

Two condition bases exist (live-weight BCS for detailed animals vs health-derived
for aggregates); `herdStatus` publishes which score it used only by value, not a
`basis` tag on the herd row. Minor friction. Stage verdict: **implemented, runtime
not re-probed.**
