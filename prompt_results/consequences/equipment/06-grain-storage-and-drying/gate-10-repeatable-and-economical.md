# Gate 10 - Repeatable and economical

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | A second storage season with the same tools; no new ids are minted by the audit. |
| Registration/availability predicate | Tools remain registered; year-scoped stamps roll over; structures and assets persist. |
| Handler | Same handlers as season one. |
| Engine mutation | `clock.ts#advancePhase` rolls the year with no state reset; prep stamps re-price only in their year; failed assets persist until repaired; pest population persists. |
| Scheduler/Night caller | Same Night passes every day of the second season. |
| Persisted state | Lots, structures, assets, batches (capped 24), dryer tank, ledger. |
| Observation/alert | Year-stamped notices re-emit once per new year for still-failing assets. |
| Recovery action | Same paid actions, minus dryer service (unreachable). |
| Buyer/disposal gate | Same persisted grade truth. |
| Ledger/NAV settlement | `scoring.ts#scoreFarmRun` publishes dual-basis NAV; carryover inventory remains marked at the same basis. |
| Exact source symbol | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay`; `src/farmbench/engine/clock.ts#advancePhase`. |
| Evidence class | source-verified |

**Verdict: PASS technically / PARTIAL economically.** A second season reaches a terminal state without a harness fault by construction (pure rollover, bounded queues, capped populations, once-keyed charges). Economically, the on-farm drying fuel cost (~10.2 c/bu/point at 0.02 gal/bu/point and ~135 c/L delivered diesel) is several times the commercial overflow schedule (2 c/bu/point + 10 c/bu base) that cannot be reached; pest bait is optional while contamination is bypassable at spot; and the dryer-controller capital has no earning path. Guards fail safely (refusals leave state unchanged), but the economic viability of the drying enterprise is capped by F-06-01/F-06-02.
