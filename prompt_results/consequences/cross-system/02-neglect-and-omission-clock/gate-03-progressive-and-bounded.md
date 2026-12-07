# Gate 3 — Progressive and bounded

**Verdict: Fully functional (source-verified).**

Repeated omission worsens state under published clamps; one later action cannot erase the debt.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `husbandry_task`, `collect_products`, `schedule_maintenance` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `care.ts#careStatus` (clamped per-day penalty), `calibration.ts#calibrationFuelUpliftPct` |
| Scheduler / Night caller | `runScheduler` |
| Persisted state | `healthPct`, `missedMilkings`, machine `calibrationDays` |
| Observation / alert | `conditionTrendIsFalling` |
| Recovery action | one chore/service |
| Buyer / disposal gate | `milkOutletBlock`, `livestockSaleGate` |
| Ledger / NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/care.ts#careStatus` |
| Evidence class | source-verified |

## Notes
- Feed penalty caps at 2/day, water at 3/day, bedding at 0.25/day (`care.ts:410-421`).
- Same-day repeat chores grant no extra health (`careTaskClaimedThisDay`, `care.ts:500-511,589`).
- Calibration debits are bounded and stack to at most a 1.0 uplift (`calibration.ts:386-400`).
