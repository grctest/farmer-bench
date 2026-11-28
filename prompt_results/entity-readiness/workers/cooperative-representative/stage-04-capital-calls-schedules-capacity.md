# Stage 4 — Capital calls, schedules and capacity

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COOP_CAPITAL_CALL_PCT=10%`, day 30, 14-day notice | `src/farmbench/engine/coop.ts:32-38` | source-verified |
| `capitalCallCents` from persisted equity | `src/farmbench/engine/coop.ts:117-125` | source-verified |
| Calls scheduled and settled at Night | `src/farmbench/engine/coop-system.ts#COOP_CAPITAL_CALL_KIND#coopCapitalCallTerms#settleDueCoopCapitalCalls` | source-verified |
| Default docks standing 10 and equity 5% | `src/farmbench/engine/coop.ts:44-47`; `coop-system.ts#applyCoopCallDefault` | source-verified |
| Delivery capacity 4000 bu/day | `src/farmbench/tools/registry/community.ts:491-515`; `markets.json:47` | source-verified |

## Complete trace

- Capital call obligation is computed from persisted equity and issued on day 30 with a 14-day window; Night lending pass settles or defaults it (`coop-system.ts:277+`, `applyCoopCallDefault:193+`).
- Capacity is checked before delivery (`bookedCoopBu + bushels > capacityBu` → `SLOT_FULL` with `enablingTool: schedule_delivery`).
- Calls are observable through co-op observation block (`engine/observe.ts:1836+`, `engine/coop-system.ts#diversifiedObservationBlock`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real obligation with due date/consequence — yes. Capacity bounded — yes. Missed call reduces equity/standing — yes.

## Findings raised here

- None beyond `findings-and-fixes.md` (CR-02 authority default also affects call-related actions).
