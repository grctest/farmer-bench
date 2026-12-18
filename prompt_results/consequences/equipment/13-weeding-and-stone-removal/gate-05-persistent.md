# Gate 5 - Persistent

Whether stone load, seedbank, resistance, compaction, wear, debt and damaged
output survive documented ticks/phases/years.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | None needed; persistence is observed across `end_phase`/`end_day` and the day-365 rollover, then read with `get_field_status`, `get_machinery_status`, `get_nav_breakdown`. |
| Registration/availability predicate | n/a (state property). |
| Handler | n/a (state property). |
| Engine mutation | No reset writer found for `stoneLoad`, `weedSeedbank`, `weedResistance`, `compaction`, `deepCompaction`, machine `condition`/`engineHours`, or `ledger`. |
| Scheduler/Night caller | `clock.ts` advances `yearIndex + 1` at rollover; `agronomy.ts` continues to advance seedbank; `machinery-system.ts` continues wear and cold exposure; `finance-system.ts` carries debt. |
| Persisted state | `FarmState.fields[]`, `FarmState.machinery.machines[]`, `FarmState.ledger`, `FarmState.inventory[]`, `FarmState.finance`. |
| Observation/alert | Reads the same persisted fields; `deepCompactionCarryoverAlerts` discloses the carried deep-compaction factor at the year boundary. |
| Recovery action | Paid passes/treatment/repair; no free reset. |
| Buyer/disposal gate | Persisted lot grade/value travels with stored lots. |
| Ledger/NAV settlement | NAV computed from the persisted state; no rollover posting resets it. |
| Exact source symbol | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; `src/farmbench/engine/clock.ts` year rollover. |
| Evidence class | source-verified |

**Verdict: PASS.**

- `clock.ts` rolls `yearIndex + 1` and wraps the day; it does not touch fields,
  machinery, inventory or finance.
- Crop completion spreads the existing field (`...field`) and only removes the
  stand, so stone/weed/compaction survive harvest and replanting.
- `deepCompactionCarryover` explicitly clamps the carried factor across day 365
  and is labelled as a persisted settlement input.
- Machine condition, engine hours, calibration stamps, cleanout stamps and
  ledger debt persist on `MachineState`/`FarmState`.
- Stored lots keep their stamped quality (`advanceStoredCropQuality` ages them;
  it never restores them).

The 730-day claim is source-derived only: no two-year run was executed, but no
code path was found that would clear these fields at a year boundary.
